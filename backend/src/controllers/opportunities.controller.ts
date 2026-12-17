import { NextFunction, Request, Response } from 'express';
import {
  prisma,
  EmploymentType,
  ModerationStatus,
  Prisma,
  WarningStatus,
} from '@trusthire/database';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { createOpportunitySchema } from '../validators/schemas';
import { parsePagination, sendSuccess } from '../utils/response';
import { Errors } from '../utils/errors';
import { redactEmail, sha256Hex, slugify } from '../utils/sanitize';
import {
  evaluateOpportunityRisk,
  RiskRuleInput,
} from '../modules/risk-engine/risk-engine.service';
import { buildCredibilityPanel } from '../modules/credibility/credibility.service';
import { recordAuditLog } from '../services/audit.service';

async function loadActiveRules(): Promise<RiskRuleInput[]> {
  const rows = await prisma.fraudRule.findMany({ where: { isActive: true } });
  return rows.map((r) => ({
    code: r.code,
    name: r.name,
    category: r.category,
    patternOrKeywords: Array.isArray(r.patternOrKeywords)
      ? r.patternOrKeywords.map(String)
      : [],
    weight: r.weight,
    severity: r.severity,
    isActive: r.isActive,
  }));
}

export async function listOpportunities(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const { page, limit, skip } = parsePagination(req.query as Record<string, unknown>);
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const employmentType =
      typeof req.query.employmentType === 'string' ? req.query.employmentType.trim() : '';
    const moderationStatus =
      typeof req.query.moderationStatus === 'string' ? req.query.moderationStatus.trim() : '';
    const mine = req.query.mine === 'true' && req.auth;

    const where: Prisma.JobOpportunityWhereInput = {
      deletedAt: null,
      ...(mine ? { submittedByUserId: req.auth!.userId } : {}),
      ...(q
        ? {
            OR: [
              { title: { contains: q, mode: 'insensitive' } },
              { companyNameSnapshot: { contains: q, mode: 'insensitive' } },
              { recruiterNameSnapshot: { contains: q, mode: 'insensitive' } },
              { recruiterEmailSnapshot: { contains: q, mode: 'insensitive' } },
              { applicationUrl: { contains: q, mode: 'insensitive' } },
              { companyWebsiteSnapshot: { contains: q, mode: 'insensitive' } },
            ],
          }
        : {}),
      ...(employmentType &&
      Object.values(EmploymentType).includes(employmentType as EmploymentType)
        ? { employmentType: employmentType as EmploymentType }
        : {}),
      ...(moderationStatus &&
      Object.values(ModerationStatus).includes(moderationStatus as ModerationStatus)
        ? { moderationStatus: moderationStatus as ModerationStatus }
        : {}),
    };

    const [total, items] = await Promise.all([
      prisma.jobOpportunity.count({ where }),
      prisma.jobOpportunity.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: {
          company: {
            select: {
              id: true,
              name: true,
              slug: true,
              verificationStatus: true,
              _count: { select: { communityWarnings: { where: { status: WarningStatus.ACTIVE } } } },
            },
          },
          recruiter: {
            select: {
              id: true,
              fullName: true,
              identityVerificationStatus: true,
              companyAssociationStatus: true,
            },
          },
          riskAssessments: { orderBy: { assessedAt: 'desc' }, take: 1 },
          _count: {
            select: {
              fraudReports: { where: { deletedAt: null } },
              communityWarnings: { where: { status: WarningStatus.ACTIVE } },
            },
          },
        },
      }),
    ]);

    const formatted = items.map((opp) => {
      const latestRisk = opp.riskAssessments[0] || null;
      const activeWarnings =
        opp._count.communityWarnings + (opp.company?._count.communityWarnings ?? 0);
      return {
        ...opp,
        recruiterEmailMasked: redactEmail(opp.recruiterEmailSnapshot),
        recruiterEmailSnapshot: undefined,
        contactDetails: undefined,
        credibility: buildCredibilityPanel({
          companyVerificationStatus: opp.company?.verificationStatus,
          recruiterIdentityStatus: opp.recruiter?.identityVerificationStatus,
          recruiterAssociationStatus: opp.recruiter?.companyAssociationStatus,
          listingModerationStatus: opp.moderationStatus,
          latestRiskCategory: latestRisk?.riskCategory,
          latestRiskScore: latestRisk?.riskScore,
          communityReportCount: opp._count.fraudReports,
          activeWarningCount: activeWarnings,
          lastReviewedAt: opp.lastReviewedAt,
        }),
      };
    });

    return sendSuccess(res, formatted, 200, {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getOpportunityById(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const idOrSlug = req.params.id;
    const opp = await prisma.jobOpportunity.findFirst({
      where: {
        deletedAt: null,
        OR: [{ id: idOrSlug }, { slug: idOrSlug }],
      },
      include: {
        company: {
          include: {
            communityWarnings: { where: { status: WarningStatus.ACTIVE } },
          },
        },
        recruiter: {
          select: {
            id: true,
            fullName: true,
            position: true,
            identityVerificationStatus: true,
            companyAssociationStatus: true,
          },
        },
        riskAssessments: { orderBy: { assessedAt: 'desc' }, take: 3 },
        communityWarnings: { where: { status: WarningStatus.ACTIVE } },
        _count: {
          select: {
            fraudReports: { where: { deletedAt: null } },
          },
        },
      },
    });

    if (!opp) {
      return next(Errors.notFound('Opportunity not found'));
    }

    await prisma.jobOpportunity.update({
      where: { id: opp.id },
      data: { viewCount: { increment: 1 } },
    });

    let isSaved = false;
    if (req.auth) {
      const saved = await prisma.savedOpportunity.findUnique({
        where: { userId_opportunityId: { userId: req.auth.userId, opportunityId: opp.id } },
      });
      isSaved = Boolean(saved);
    }

    const latestRisk = opp.riskAssessments[0] || null;
    const activeWarningMap = new Map<string, (typeof opp.communityWarnings)[number]>();
    for (const w of opp.communityWarnings) activeWarningMap.set(w.id, w);
    for (const w of opp.company?.communityWarnings ?? []) activeWarningMap.set(w.id, w);

    const activeWarnings = Array.from(activeWarningMap.values());

    // Similar reported listings for community context
    const similarReported = await prisma.jobOpportunity.findMany({
      where: {
        id: { not: opp.id },
        deletedAt: null,
        companyNameSnapshot: { equals: opp.companyNameSnapshot, mode: 'insensitive' },
        fraudReports: { some: { deletedAt: null } },
      },
      take: 3,
      select: {
        id: true,
        title: true,
        slug: true,
        moderationStatus: true,
        _count: { select: { fraudReports: true } },
      },
    });

    return sendSuccess(res, {
      ...opp,
      recruiterEmailMasked: redactEmail(opp.recruiterEmailSnapshot),
      recruiterEmailSnapshot:
        req.auth?.role === 'ADMIN' || req.auth?.role === 'SUPER_ADMIN'
          ? opp.recruiterEmailSnapshot
          : undefined,
      contactDetails:
        req.auth?.role === 'ADMIN' || req.auth?.role === 'SUPER_ADMIN'
          ? opp.contactDetails
          : undefined,
      isSaved,
      activeWarnings,
      similarReportedListings: similarReported,
      credibility: buildCredibilityPanel({
        companyVerificationStatus: opp.company?.verificationStatus,
        recruiterIdentityStatus: opp.recruiter?.identityVerificationStatus,
        recruiterAssociationStatus: opp.recruiter?.companyAssociationStatus,
        listingModerationStatus: opp.moderationStatus,
        latestRiskCategory: latestRisk?.riskCategory,
        latestRiskScore: latestRisk?.riskScore,
        communityReportCount: opp._count.fraudReports,
        activeWarningCount: activeWarnings.length,
        lastReviewedAt: opp.lastReviewedAt,
      }),
    });
  } catch (err) {
    return next(err);
  }
}

export async function createOpportunity(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const parsed = createOpportunitySchema.parse(req.body);

    let matchedCompany = parsed.companyId
      ? await prisma.company.findFirst({ where: { id: parsed.companyId, deletedAt: null } })
      : await prisma.company.findFirst({
          where: { name: { equals: parsed.companyName, mode: 'insensitive' }, deletedAt: null },
        });

    const recruiterProfile = await prisma.recruiterProfile.findUnique({
      where: { userId: req.auth!.userId },
    });

    const duplicateHash = sha256Hex(`${parsed.title}|${parsed.companyName}`);
    const duplicateCount = await prisma.jobOpportunity.count({
      where: { duplicateHash, deletedAt: null },
    });

    const baseSlug = slugify(`${parsed.title}-${parsed.companyName}`) || 'opportunity';
    const slug = `${baseSlug}-${Date.now().toString().slice(-5)}`;

    const rules = await loadActiveRules();
    const assessment = evaluateOpportunityRisk(
      {
        title: parsed.title,
        description: parsed.description,
        companyName: parsed.companyName,
        companyWebsite: parsed.companyWebsite || matchedCompany?.officialWebsite,
        recruiterEmail: parsed.recruiterEmail || recruiterProfile?.professionalEmail,
        applicationUrl: parsed.applicationUrl,
        salaryOrStipend: parsed.salaryOrStipend,
        employmentType: parsed.employmentType,
        asksRegistrationFee: parsed.asksRegistrationFee,
        registrationFeeAmount: parsed.registrationFeeAmount,
        requiredDocuments: parsed.requiredDocuments,
        advertisementSource: parsed.advertisementSource,
        companyVerificationStatus: matchedCompany?.verificationStatus,
        duplicateCount,
      },
      rules
    );

    // Every new submission enters moderation review (PENDING_REVIEW) before approval
    const opportunity = await prisma.jobOpportunity.create({
      data: {
        title: parsed.title,
        slug,
        companyId: matchedCompany?.id ?? null,
        submittedByUserId: req.auth!.userId,
        recruiterId: recruiterProfile?.id ?? null,
        companyNameSnapshot: parsed.companyName,
        companyWebsiteSnapshot: parsed.companyWebsite || null,
        recruiterNameSnapshot: parsed.recruiterName || recruiterProfile?.fullName || null,
        recruiterEmailSnapshot: parsed.recruiterEmail || recruiterProfile?.professionalEmail || null,
        description: parsed.description,
        employmentType: parsed.employmentType,
        location: parsed.location,
        isRemote: parsed.isRemote,
        salaryOrStipend: parsed.salaryOrStipend || null,
        applicationUrl: parsed.applicationUrl || null,
        advertisementSource: parsed.advertisementSource,
        requiredDocuments: parsed.requiredDocuments || null,
        asksRegistrationFee: parsed.asksRegistrationFee,
        registrationFeeAmount: parsed.registrationFeeAmount || null,
        contactDetails: parsed.contactDetails || null,
        moderationStatus: ModerationStatus.PENDING_REVIEW,
        duplicateHash,
        riskAssessments: {
          create: {
            riskScore: assessment.riskScore,
            riskCategory: assessment.riskCategory,
            indicators: assessment.indicators as unknown as Prisma.InputJsonValue,
            explanations: assessment.explanations as unknown as Prisma.InputJsonValue,
            suggestedNextSteps: assessment.suggestedNextSteps as unknown as Prisma.InputJsonValue,
            engineVersion: assessment.engineVersion,
            assessmentType: assessment.assessmentType,
            disclaimer: assessment.disclaimer,
          },
        },
      },
      include: {
        company: { select: { id: true, name: true, verificationStatus: true } },
        riskAssessments: { orderBy: { assessedAt: 'desc' }, take: 1 },
      },
    });

    await recordAuditLog({
      actorUserId: req.auth!.userId,
      actorRole: req.auth!.role,
      action: 'OPPORTUNITY_SUBMITTED',
      resourceType: 'JobOpportunity',
      resourceId: opportunity.id,
      ipAddress: req.ip,
      statusCode: 201,
      details: { riskScore: assessment.riskScore, duplicateCount },
    });

    return sendSuccess(
      res,
      {
        opportunity,
        duplicateDetected: duplicateCount > 0,
        duplicateCount,
        assessment,
      },
      201
    );
  } catch (err) {
    return next(err);
  }
}

export async function analyzeOpportunity(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const opp = await prisma.jobOpportunity.findFirst({
      where: { id: req.params.id, deletedAt: null },
      include: { company: true },
    });
    if (!opp) return next(Errors.notFound('Opportunity not found'));

    const duplicateCount = await prisma.jobOpportunity.count({
      where: { duplicateHash: opp.duplicateHash, id: { not: opp.id }, deletedAt: null },
    });

    const rules = await loadActiveRules();
    const result = evaluateOpportunityRisk(
      {
        title: opp.title,
        description: opp.description,
        companyName: opp.companyNameSnapshot,
        companyWebsite: opp.companyWebsiteSnapshot || opp.company?.officialWebsite,
        recruiterEmail: opp.recruiterEmailSnapshot,
        applicationUrl: opp.applicationUrl,
        salaryOrStipend: opp.salaryOrStipend,
        employmentType: opp.employmentType,
        asksRegistrationFee: opp.asksRegistrationFee,
        registrationFeeAmount: opp.registrationFeeAmount,
        requiredDocuments: opp.requiredDocuments,
        advertisementSource: opp.advertisementSource,
        companyVerificationStatus: opp.company?.verificationStatus,
        duplicateCount,
      },
      rules
    );

    const savedAssessment = await prisma.opportunityRiskAssessment.create({
      data: {
        opportunityId: opp.id,
        riskScore: result.riskScore,
        riskCategory: result.riskCategory,
        indicators: result.indicators as unknown as Prisma.InputJsonValue,
        explanations: result.explanations as unknown as Prisma.InputJsonValue,
        suggestedNextSteps: result.suggestedNextSteps as unknown as Prisma.InputJsonValue,
        engineVersion: result.engineVersion,
        assessmentType: result.assessmentType,
        disclaimer: result.disclaimer,
      },
    });

    return sendSuccess(res, savedAssessment, 201);
  } catch (err) {
    return next(err);
  }
}

export async function toggleSaveOpportunity(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const opp = await prisma.jobOpportunity.findFirst({
      where: { id: req.params.id, deletedAt: null },
    });
    if (!opp) return next(Errors.notFound('Opportunity not found'));

    const existing = await prisma.savedOpportunity.findUnique({
      where: {
        userId_opportunityId: { userId: req.auth!.userId, opportunityId: opp.id },
      },
    });

    if (existing) {
      await prisma.savedOpportunity.delete({ where: { id: existing.id } });
      return sendSuccess(res, { saved: false, opportunityId: opp.id });
    }

    await prisma.savedOpportunity.create({
      data: {
        userId: req.auth!.userId,
        opportunityId: opp.id,
      },
    });
    return sendSuccess(res, { saved: true, opportunityId: opp.id }, 201);
  } catch (err) {
    return next(err);
  }
}

export async function listSavedOpportunities(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const items = await prisma.savedOpportunity.findMany({
      where: { userId: req.auth!.userId },
      orderBy: { createdAt: 'desc' },
      include: {
        opportunity: {
          include: {
            company: { select: { id: true, name: true, verificationStatus: true } },
            riskAssessments: { orderBy: { assessedAt: 'desc' }, take: 1 },
          },
        },
      },
    });
    return sendSuccess(res, items);
  } catch (err) {
    return next(err);
  }
}
