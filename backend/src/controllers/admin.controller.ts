import { NextFunction, Response } from 'express';
import {
  prisma,
  AccountStatus,
  AdminActionType,
  ModerationStatus,
  NotificationType,
  Prisma,
  ReportPriority,
  ReportStatus,
  UserRole,
  VerificationStatus,
  WarningStatus,
} from '@trusthire/database';
import { z } from 'zod';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import {
  adminOpportunityModerationSchema,
  adminUpdateReportStatusSchema,
  adminVerificationDecisionSchema,
  createWarningSchema,
  updateFraudRuleSchema,
  updateWarningSchema,
} from '../validators/schemas';
import { parsePagination, sendSuccess } from '../utils/response';
import { Errors } from '../utils/errors';
import { slugify } from '../utils/sanitize';
import { createNotification } from '../services/notification.service';
import { recordAuditLog } from '../services/audit.service';

export async function getAdminDashboard(
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const [
      totalUsers,
      totalCompanies,
      totalRecruiters,
      totalOpportunities,
      pendingCompanyVerifs,
      pendingRecruiterVerifs,
      pendingReports,
      confirmedViolations,
      opportunitiesRequiringReview,
      reportsByCategory,
      riskDistribution,
      recentReports,
      recentAdminActions,
    ] = await Promise.all([
      prisma.user.count({ where: { deletedAt: null } }),
      prisma.company.count({ where: { deletedAt: null } }),
      prisma.recruiterProfile.count({ where: { deletedAt: null } }),
      prisma.jobOpportunity.count({ where: { deletedAt: null } }),
      prisma.companyVerification.count({
        where: { status: VerificationStatus.VERIFICATION_PENDING },
      }),
      prisma.recruiterVerification.count({
        where: { status: VerificationStatus.VERIFICATION_PENDING },
      }),
      prisma.fraudReport.count({
        where: {
          deletedAt: null,
          status: {
            in: [
              ReportStatus.SUBMITTED,
              ReportStatus.UNDER_REVIEW,
              ReportStatus.INVESTIGATING,
              ReportStatus.ADDITIONAL_INFO_REQUIRED,
            ],
          },
        },
      }),
      prisma.fraudReport.count({
        where: { deletedAt: null, status: ReportStatus.CONFIRMED_VIOLATION },
      }),
      prisma.jobOpportunity.count({
        where: {
          deletedAt: null,
          moderationStatus: { in: [ModerationStatus.PENDING_REVIEW, ModerationStatus.UNDER_REVIEW] },
        },
      }),
      prisma.fraudReport.groupBy({
        by: ['category'],
        where: { deletedAt: null },
        _count: { _all: true },
      }),
      prisma.opportunityRiskAssessment.groupBy({
        by: ['riskCategory'],
        _count: { _all: true },
      }),
      prisma.fraudReport.findMany({
        where: { deletedAt: null },
        select: { createdAt: true, status: true },
        orderBy: { createdAt: 'asc' },
        take: 200,
      }),
      prisma.adminAction.findMany({
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: {
          admin: { select: { id: true, fullName: true, role: true } },
        },
      }),
    ]);

    // Group reports by month for time-series chart
    const reportsByMonthMap = new Map<string, number>();
    for (const r of recentReports) {
      const key = r.createdAt.toISOString().slice(0, 7);
      reportsByMonthMap.set(key, (reportsByMonthMap.get(key) || 0) + 1);
    }

    return sendSuccess(res, {
      metrics: {
        totalUsers,
        totalCompanies,
        totalRecruiters,
        totalOpportunities,
        pendingVerificationRequests: pendingCompanyVerifs + pendingRecruiterVerifs,
        pendingFraudReports: pendingReports,
        confirmedViolations,
        opportunitiesRequiringReview,
      },
      visualizations: {
        reportsOverTime: Array.from(reportsByMonthMap.entries()).map(([month, count]) => ({
          month,
          count,
        })),
        reportCategories: reportsByCategory.map((c) => ({
          category: c.category,
          count: c._count._all,
        })),
        riskDistribution: riskDistribution.map((r) => ({
          riskCategory: r.riskCategory,
          count: r._count._all,
        })),
        verificationBreakdown: {
          pendingCompanyVerifs,
          pendingRecruiterVerifs,
        },
        moderationActivity: recentAdminActions,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function listAdminReports(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const { page, limit, skip } = parsePagination(req.query as Record<string, unknown>);
    const status = typeof req.query.status === 'string' ? req.query.status : '';
    const category = typeof req.query.category === 'string' ? req.query.category : '';

    const where: Prisma.FraudReportWhereInput = {
      deletedAt: null,
      ...(status && Object.values(ReportStatus).includes(status as ReportStatus)
        ? { status: status as ReportStatus }
        : {}),
      ...(category ? { category: category as Prisma.EnumFraudReportCategoryFilter } : {}),
    };

    const [total, items] = await Promise.all([
      prisma.fraudReport.count({ where }),
      prisma.fraudReport.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: {
          reporter: { select: { id: true, fullName: true, email: true } },
          company: { select: { id: true, name: true, verificationStatus: true } },
          opportunity: { select: { id: true, title: true, moderationStatus: true } },
          _count: { select: { evidenceFiles: true, comments: true } },
        },
      }),
    ]);

    return sendSuccess(res, items, 200, {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateAdminReportStatus(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const report = await prisma.fraudReport.findFirst({
      where: { id: req.params.id, deletedAt: null },
    });
    if (!report) return next(Errors.notFound('Fraud report not found'));

    const parsed = adminUpdateReportStatusSchema.parse(req.body);
    const updated = await prisma.fraudReport.update({
      where: { id: report.id },
      data: {
        status: parsed.status,
        priority: parsed.escalate ? ReportPriority.CRITICAL : parsed.priority ?? report.priority,
        assignedAdminId: req.auth!.userId,
        ...(parsed.resolutionSummary !== undefined
          ? { resolutionSummary: parsed.resolutionSummary }
          : {}),
        ...(parsed.isPublicSummaryApproved !== undefined
          ? { isPublicSummaryApproved: parsed.isPublicSummaryApproved }
          : {}),
      },
    });

    await prisma.adminAction.create({
      data: {
        adminId: req.auth!.userId,
        actionType: parsed.escalate
          ? AdminActionType.ESCALATE_REPORT
          : AdminActionType.UPDATE_REPORT_STATUS,
        targetType: 'FraudReport',
        targetId: report.id,
        reportId: report.id,
        previousState: { status: report.status, priority: report.priority },
        newState: { status: updated.status, priority: updated.priority },
        notes: parsed.moderationNotes || parsed.resolutionSummary || null,
        evidenceReviewed: true,
      },
    });

    const notifType =
      parsed.status === ReportStatus.ADDITIONAL_INFO_REQUIRED
        ? NotificationType.ADDITIONAL_EVIDENCE_REQUESTED
        : NotificationType.REPORT_STATUS_UPDATED;

    await createNotification({
      userId: report.reporterId,
      type: notifType,
      title: `Report ${report.reportCode} Updated`,
      message: `Status changed to ${parsed.status.replace(/_/g, ' ')}.${
        parsed.resolutionSummary ? ` Note: ${parsed.resolutionSummary}` : ''
      }`,
      linkUrl: `/reports/${report.id}`,
    });

    await recordAuditLog({
      actorUserId: req.auth!.userId,
      actorRole: req.auth!.role,
      action: parsed.escalate ? 'ADMIN_ESCALATE_REPORT' : 'ADMIN_UPDATE_REPORT_STATUS',
      resourceType: 'FraudReport',
      resourceId: report.id,
      ipAddress: req.ip,
      statusCode: 200,
    });

    return sendSuccess(res, updated);
  } catch (err) {
    return next(err);
  }
}

export async function listAdminVerifications(
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const [companyVerifications, recruiterVerifications] = await Promise.all([
      prisma.companyVerification.findMany({
        orderBy: { createdAt: 'desc' },
        take: 50,
        include: {
          company: { select: { id: true, name: true, officialWebsite: true, verificationStatus: true } },
          submittedBy: { select: { id: true, fullName: true, email: true } },
        },
      }),
      prisma.recruiterVerification.findMany({
        orderBy: { createdAt: 'desc' },
        take: 50,
        include: {
          recruiter: {
            select: {
              id: true,
              userId: true,
              fullName: true,
              professionalEmail: true,
              position: true,
              identityVerificationStatus: true,
              companyAssociationStatus: true,
            },
          },
          company: { select: { id: true, name: true, verificationStatus: true } },
        },
      }),
    ]);

    return sendSuccess(res, { companyVerifications, recruiterVerifications });
  } catch (err) {
    return next(err);
  }
}

export async function decideVerification(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const parsed = adminVerificationDecisionSchema.parse(req.body);
    const id = req.params.id;

    if (parsed.type === 'company') {
      const verif = await prisma.companyVerification.findUnique({
        where: { id },
        include: { company: true },
      });
      if (!verif) return next(Errors.notFound('Company verification request not found'));

      const [updated] = await prisma.$transaction([
        prisma.companyVerification.update({
          where: { id },
          data: {
            status: parsed.status,
            reviewerId: req.auth!.userId,
            reviewerNotes: parsed.reviewerNotes,
            rejectionReason: parsed.rejectionReason || null,
            reviewedAt: new Date(),
          },
        }),
        prisma.company.update({
          where: { id: verif.companyId },
          data: {
            verificationStatus: parsed.status,
            ...(parsed.status === VerificationStatus.VERIFIED
              ? { lastVerifiedAt: new Date() }
              : {}),
          },
        }),
      ]);

      await prisma.adminAction.create({
        data: {
          adminId: req.auth!.userId,
          actionType:
            parsed.status === VerificationStatus.VERIFIED
              ? AdminActionType.APPROVE_COMPANY_VERIFICATION
              : parsed.status === VerificationStatus.SUSPENDED
              ? AdminActionType.SUSPEND_COMPANY
              : AdminActionType.REJECT_COMPANY_VERIFICATION,
          targetType: 'CompanyVerification',
          targetId: id,
          companyVerificationId: id,
          previousState: { status: verif.status },
          newState: { status: parsed.status },
          notes: parsed.reviewerNotes,
          evidenceReviewed: true,
        },
      });

      await createNotification({
        userId: verif.submittedByUserId,
        type: NotificationType.VERIFICATION_UPDATED,
        title: `Company Verification: ${parsed.status.replace(/_/g, ' ')}`,
        message: `${verif.company.name} verification status updated to ${parsed.status.replace(/_/g, ' ')}.`,
        linkUrl: `/companies/${verif.companyId}`,
      });

      await recordAuditLog({
        actorUserId: req.auth!.userId,
        actorRole: req.auth!.role,
        action: 'ADMIN_COMPANY_VERIFICATION_DECISION',
        resourceType: 'CompanyVerification',
        resourceId: id,
        ipAddress: req.ip,
        statusCode: 200,
      });

      return sendSuccess(res, updated);
    }

    const recVerif = await prisma.recruiterVerification.findUnique({
      where: { id },
      include: { recruiter: true },
    });
    if (!recVerif) return next(Errors.notFound('Recruiter verification request not found'));

    const [updatedRecVerif] = await prisma.$transaction([
      prisma.recruiterVerification.update({
        where: { id },
        data: {
          status: parsed.status,
          reviewerId: req.auth!.userId,
          reviewerNotes: parsed.reviewerNotes,
          rejectionReason: parsed.rejectionReason || null,
          reviewedAt: new Date(),
        },
      }),
      prisma.recruiterProfile.update({
        where: { id: recVerif.recruiterId },
        data: {
          identityVerificationStatus: parsed.status,
          companyAssociationStatus: recVerif.companyId ? parsed.status : VerificationStatus.NOT_VERIFIED,
        },
      }),
    ]);

    await prisma.adminAction.create({
      data: {
        adminId: req.auth!.userId,
        actionType:
          parsed.status === VerificationStatus.VERIFIED
            ? AdminActionType.APPROVE_RECRUITER_VERIFICATION
            : AdminActionType.REJECT_RECRUITER_VERIFICATION,
        targetType: 'RecruiterVerification',
        targetId: id,
        recruiterVerificationId: id,
        previousState: { status: recVerif.status },
        newState: { status: parsed.status },
        notes: parsed.reviewerNotes,
        evidenceReviewed: true,
      },
    });

    await createNotification({
      userId: recVerif.recruiter.userId,
      type: NotificationType.VERIFICATION_UPDATED,
      title: `Recruiter Verification: ${parsed.status.replace(/_/g, ' ')}`,
      message: `Your recruiter verification decision: ${parsed.status.replace(/_/g, ' ')}.`,
      linkUrl: '/recruiter',
    });

    await recordAuditLog({
      actorUserId: req.auth!.userId,
      actorRole: req.auth!.role,
      action: 'ADMIN_RECRUITER_VERIFICATION_DECISION',
      resourceType: 'RecruiterVerification',
      resourceId: id,
      ipAddress: req.ip,
      statusCode: 200,
    });

    return sendSuccess(res, updatedRecVerif);
  } catch (err) {
    return next(err);
  }
}

export async function listAdminOpportunities(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const status = typeof req.query.status === 'string' ? req.query.status : '';
    const items = await prisma.jobOpportunity.findMany({
      where: {
        deletedAt: null,
        ...(status && Object.values(ModerationStatus).includes(status as ModerationStatus)
          ? { moderationStatus: status as ModerationStatus }
          : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: 60,
      include: {
        company: { select: { id: true, name: true, verificationStatus: true } },
        submittedBy: { select: { id: true, fullName: true, email: true, role: true } },
        riskAssessments: { orderBy: { assessedAt: 'desc' }, take: 1 },
        _count: { select: { fraudReports: true } },
      },
    });
    return sendSuccess(res, items);
  } catch (err) {
    return next(err);
  }
}

export async function moderateOpportunity(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const opp = await prisma.jobOpportunity.findFirst({
      where: { id: req.params.id, deletedAt: null },
    });
    if (!opp) return next(Errors.notFound('Opportunity not found'));

    const parsed = adminOpportunityModerationSchema.parse(req.body);
    const updated = await prisma.jobOpportunity.update({
      where: { id: opp.id },
      data: {
        moderationStatus: parsed.moderationStatus,
        moderationNotes: parsed.moderationNotes,
        lastReviewedAt: new Date(),
      },
    });

    const actionType =
      parsed.moderationStatus === ModerationStatus.APPROVED
        ? AdminActionType.APPROVE_OPPORTUNITY
        : parsed.moderationStatus === ModerationStatus.FLAGGED
        ? AdminActionType.FLAG_OPPORTUNITY
        : AdminActionType.REJECT_OPPORTUNITY;

    await prisma.adminAction.create({
      data: {
        adminId: req.auth!.userId,
        actionType,
        targetType: 'JobOpportunity',
        targetId: opp.id,
        previousState: { moderationStatus: opp.moderationStatus },
        newState: { moderationStatus: updated.moderationStatus },
        notes: parsed.moderationNotes,
      },
    });

    await createNotification({
      userId: opp.submittedByUserId,
      type: NotificationType.LISTING_MODERATION_UPDATED,
      title: 'Opportunity Moderation Update',
      message: `"${opp.title}" status updated to ${parsed.moderationStatus.replace(/_/g, ' ')}.`,
      linkUrl: `/opportunities/${opp.id}`,
    });

    await recordAuditLog({
      actorUserId: req.auth!.userId,
      actorRole: req.auth!.role,
      action: 'ADMIN_MODERATE_OPPORTUNITY',
      resourceType: 'JobOpportunity',
      resourceId: opp.id,
      ipAddress: req.ip,
      statusCode: 200,
    });

    return sendSuccess(res, updated);
  } catch (err) {
    return next(err);
  }
}

export async function issueWarning(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const parsed = createWarningSchema.parse(req.body);
    const slug = `${slugify(parsed.title)}-${Date.now().toString().slice(-5)}`;

    const warning = await prisma.communityWarning.create({
      data: {
        title: parsed.title,
        slug,
        summary: parsed.summary,
        warningType: parsed.warningType,
        severity: parsed.severity,
        companyId: parsed.companyId ?? null,
        recruiterId: parsed.recruiterId ?? null,
        opportunityId: parsed.opportunityId ?? null,
        sourceReportId: parsed.sourceReportId ?? null,
        issuedByAdminId: req.auth!.userId,
        evidenceSummary: parsed.evidenceSummary,
        status: WarningStatus.ACTIVE,
      },
    });

    await prisma.adminAction.create({
      data: {
        adminId: req.auth!.userId,
        actionType: AdminActionType.ISSUE_PUBLIC_WARNING,
        targetType: 'CommunityWarning',
        targetId: warning.id,
        warningId: warning.id,
        newState: { severity: warning.severity, status: warning.status },
        notes: parsed.evidenceSummary,
        evidenceReviewed: true,
      },
    });

    await recordAuditLog({
      actorUserId: req.auth!.userId,
      actorRole: req.auth!.role,
      action: 'ADMIN_ISSUE_PUBLIC_WARNING',
      resourceType: 'CommunityWarning',
      resourceId: warning.id,
      ipAddress: req.ip,
      statusCode: 201,
    });

    return sendSuccess(res, warning, 201);
  } catch (err) {
    return next(err);
  }
}

export async function updateWarning(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const existing = await prisma.communityWarning.findUnique({ where: { id: req.params.id } });
    if (!existing) return next(Errors.notFound('Community warning not found'));

    const parsed = updateWarningSchema.parse(req.body);
    const updated = await prisma.communityWarning.update({
      where: { id: existing.id },
      data: {
        status: parsed.status,
        ...(parsed.summary ? { summary: parsed.summary } : {}),
        ...(parsed.evidenceSummary ? { evidenceSummary: parsed.evidenceSummary } : {}),
      },
    });

    await prisma.adminAction.create({
      data: {
        adminId: req.auth!.userId,
        actionType: AdminActionType.UPDATE_WARNING,
        targetType: 'CommunityWarning',
        targetId: existing.id,
        warningId: existing.id,
        previousState: { status: existing.status },
        newState: { status: updated.status },
      },
    });

    return sendSuccess(res, updated);
  } catch (err) {
    return next(err);
  }
}

export async function listUsersAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const users = await prisma.user.findMany({
      where: {
        deletedAt: null,
        ...(q
          ? {
              OR: [
                { fullName: { contains: q, mode: 'insensitive' } },
                { email: { contains: q, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: 60,
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        accountStatus: true,
        emailVerified: true,
        lastLoginAt: true,
        createdAt: true,
      },
    });
    return sendSuccess(res, users);
  } catch (err) {
    return next(err);
  }
}

export async function updateUserAccountStatus(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const body = z
      .object({
        accountStatus: z.enum(['ACTIVE', 'SUSPENDED', 'DEACTIVATED']),
        reason: z.string().trim().min(3).max(500).optional(),
      })
      .parse(req.body);

    const target = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (!target) return next(Errors.notFound('User not found'));
    if (target.id === req.auth!.userId) {
      return next(Errors.badRequest('You cannot suspend your own active admin account.'));
    }
    if (target.role === UserRole.SUPER_ADMIN && req.auth!.role !== UserRole.SUPER_ADMIN) {
      return next(Errors.forbidden('Only a SUPER_ADMIN can modify a SUPER_ADMIN account.'));
    }

    const updated = await prisma.user.update({
      where: { id: target.id },
      data: { accountStatus: body.accountStatus as AccountStatus },
    });

    await prisma.adminAction.create({
      data: {
        adminId: req.auth!.userId,
        actionType:
          body.accountStatus === 'ACTIVE'
            ? AdminActionType.REACTIVATE_USER
            : AdminActionType.SUSPEND_USER,
        targetType: 'User',
        targetId: target.id,
        previousState: { accountStatus: target.accountStatus },
        newState: { accountStatus: updated.accountStatus },
        notes: body.reason || null,
      },
    });

    await recordAuditLog({
      actorUserId: req.auth!.userId,
      actorRole: req.auth!.role,
      action: 'ADMIN_UPDATE_USER_STATUS',
      resourceType: 'User',
      resourceId: target.id,
      ipAddress: req.ip,
      statusCode: 200,
    });

    return sendSuccess(res, updated);
  } catch (err) {
    return next(err);
  }
}

export async function updateUserRoleSuperAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const body = z
      .object({
        role: z.enum(['JOB_SEEKER', 'RECRUITER', 'ADMIN', 'SUPER_ADMIN']),
      })
      .parse(req.body);

    const target = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (!target) return next(Errors.notFound('User not found'));

    const updated = await prisma.user.update({
      where: { id: target.id },
      data: { role: body.role as UserRole },
    });

    await prisma.adminAction.create({
      data: {
        adminId: req.auth!.userId,
        actionType: AdminActionType.UPDATE_USER_ROLE,
        targetType: 'User',
        targetId: target.id,
        previousState: { role: target.role },
        newState: { role: updated.role },
      },
    });

    await recordAuditLog({
      actorUserId: req.auth!.userId,
      actorRole: req.auth!.role,
      action: 'SUPER_ADMIN_UPDATE_USER_ROLE',
      resourceType: 'User',
      resourceId: target.id,
      ipAddress: req.ip,
      statusCode: 200,
    });

    return sendSuccess(res, updated);
  } catch (err) {
    return next(err);
  }
}

export async function listAuditLogs(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const { page, limit, skip } = parsePagination(req.query as Record<string, unknown>);
    const [total, logs, adminActions] = await Promise.all([
      prisma.auditLog.count(),
      prisma.auditLog.findMany({
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: {
          actor: { select: { id: true, fullName: true, email: true, role: true } },
        },
      }),
      prisma.adminAction.findMany({
        orderBy: { createdAt: 'desc' },
        take: 25,
        include: {
          admin: { select: { id: true, fullName: true, role: true } },
        },
      }),
    ]);

    return sendSuccess(
      res,
      { auditLogs: logs, adminActions },
      200,
      { page, limit, total, totalPages: Math.ceil(total / limit) || 1 }
    );
  } catch (err) {
    return next(err);
  }
}

export async function listFraudRules(
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const rules = await prisma.fraudRule.findMany({ orderBy: { code: 'asc' } });
    return sendSuccess(res, rules);
  } catch (err) {
    return next(err);
  }
}

export async function updateFraudRule(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const existing = await prisma.fraudRule.findUnique({ where: { id: req.params.id } });
    if (!existing) return next(Errors.notFound('Fraud rule not found'));

    const parsed = updateFraudRuleSchema.parse(req.body);
    const updated = await prisma.fraudRule.update({
      where: { id: existing.id },
      data: {
        ...(parsed.weight !== undefined ? { weight: parsed.weight } : {}),
        ...(parsed.severity !== undefined ? { severity: parsed.severity } : {}),
        ...(parsed.isActive !== undefined ? { isActive: parsed.isActive } : {}),
        ...(parsed.patternOrKeywords !== undefined
          ? { patternOrKeywords: parsed.patternOrKeywords as Prisma.InputJsonValue }
          : {}),
        updatedById: req.auth!.userId,
      },
    });

    await prisma.adminAction.create({
      data: {
        adminId: req.auth!.userId,
        actionType: AdminActionType.UPDATE_FRAUD_RULE,
        targetType: 'FraudRule',
        targetId: existing.id,
        previousState: { weight: existing.weight, isActive: existing.isActive },
        newState: { weight: updated.weight, isActive: updated.isActive },
      },
    });

    return sendSuccess(res, updated);
  } catch (err) {
    return next(err);
  }
}

export async function listPlatformSettings(
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const settings = await prisma.platformSetting.findMany({ orderBy: { key: 'asc' } });
    return sendSuccess(res, settings);
  } catch (err) {
    return next(err);
  }
}

export async function updatePlatformSetting(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const body = z
      .object({
        value: z.record(z.unknown()),
        description: z.string().trim().min(5).max(500).optional(),
      })
      .parse(req.body);

    const updated = await prisma.platformSetting.upsert({
      where: { key: req.params.key },
      create: {
        key: req.params.key,
        value: body.value as Prisma.InputJsonValue,
        description: body.description || 'Platform moderation configuration',
        updatedById: req.auth!.userId,
      },
      update: {
        value: body.value as Prisma.InputJsonValue,
        ...(body.description ? { description: body.description } : {}),
        updatedById: req.auth!.userId,
      },
    });

    await prisma.adminAction.create({
      data: {
        adminId: req.auth!.userId,
        actionType: AdminActionType.UPDATE_PLATFORM_SETTING,
        targetType: 'PlatformSetting',
        targetId: updated.id,
        newState: body.value as Prisma.InputJsonValue,
      },
    });

    return sendSuccess(res, updated);
  } catch (err) {
    return next(err);
  }
}
