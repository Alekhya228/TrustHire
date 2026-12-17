import { NextFunction, Request, Response } from 'express';
import {
  prisma,
  NotificationType,
  Prisma,
  UserRole,
  VerificationStatus,
  WarningStatus,
} from '@trusthire/database';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { companyVerificationSchema, createCompanySchema } from '../validators/schemas';
import { parsePagination, sendSuccess } from '../utils/response';
import { Errors } from '../utils/errors';
import { extractDomainFromUrl, slugify } from '../utils/sanitize';
import { storePrivateEvidenceFile } from '../config/cloudinary';
import { createNotification } from '../services/notification.service';
import { recordAuditLog } from '../services/audit.service';

export async function listCompanies(req: Request, res: Response, next: NextFunction) {
  try {
    const { page, limit, skip } = parsePagination(req.query as Record<string, unknown>);
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const industry = typeof req.query.industry === 'string' ? req.query.industry.trim() : '';
    const location = typeof req.query.location === 'string' ? req.query.location.trim() : '';
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    const sort = typeof req.query.sort === 'string' ? req.query.sort : 'name_asc';

    const where: Prisma.CompanyWhereInput = {
      deletedAt: null,
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: 'insensitive' } },
              { industry: { contains: q, mode: 'insensitive' } },
              { businessEmailDomain: { contains: q, mode: 'insensitive' } },
            ],
          }
        : {}),
      ...(industry ? { industry: { contains: industry, mode: 'insensitive' } } : {}),
      ...(location ? { location: { contains: location, mode: 'insensitive' } } : {}),
      ...(status && Object.values(VerificationStatus).includes(status as VerificationStatus)
        ? { verificationStatus: status as VerificationStatus }
        : {}),
    };

    const orderBy: Prisma.CompanyOrderByWithRelationInput =
      sort === 'newest'
        ? { createdAt: 'desc' }
        : sort === 'verified_recent'
        ? { lastVerifiedAt: 'desc' }
        : { name: 'asc' };

    const [total, companies] = await Promise.all([
      prisma.company.count({ where }),
      prisma.company.findMany({
        where,
        orderBy,
        skip,
        take: limit,
        select: {
          id: true,
          name: true,
          slug: true,
          officialWebsite: true,
          businessEmailDomain: true,
          industry: true,
          location: true,
          companySize: true,
          description: true,
          verificationStatus: true,
          lastVerifiedAt: true,
          _count: {
            select: {
              opportunities: { where: { deletedAt: null } },
              recruiters: {
                where: {
                  deletedAt: null,
                  identityVerificationStatus: VerificationStatus.VERIFIED,
                },
              },
              communityWarnings: { where: { status: WarningStatus.ACTIVE } },
            },
          },
        },
      }),
    ]);

    return sendSuccess(res, companies, 200, {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getCompanyById(req: Request, res: Response, next: NextFunction) {
  try {
    const idOrSlug = req.params.id;
    const company = await prisma.company.findFirst({
      where: {
        deletedAt: null,
        OR: [{ id: idOrSlug }, { slug: idOrSlug }],
      },
      include: {
        recruiters: {
          where: {
            deletedAt: null,
            identityVerificationStatus: VerificationStatus.VERIFIED,
          },
          select: {
            id: true,
            fullName: true,
            position: true,
            department: true,
            identityVerificationStatus: true,
            companyAssociationStatus: true,
          },
        },
        opportunities: {
          where: { deletedAt: null },
          orderBy: { createdAt: 'desc' },
          take: 15,
          include: {
            riskAssessments: { orderBy: { assessedAt: 'desc' }, take: 1 },
          },
        },
        communityWarnings: {
          where: { status: WarningStatus.ACTIVE },
          orderBy: { publishedAt: 'desc' },
        },
        verifications: {
          orderBy: { createdAt: 'desc' },
          take: 10,
          select: {
            id: true,
            status: true,
            domainProofNotes: true,
            reviewerNotes: true,
            reviewedAt: true,
            createdAt: true,
          },
        },
      },
    });

    if (!company) {
      return next(Errors.notFound('Company not found'));
    }

    return sendSuccess(res, company);
  } catch (err) {
    return next(err);
  }
}

export async function createCompany(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const parsed = createCompanySchema.parse(req.body);
    const baseSlug = slugify(parsed.name) || 'company';
    const existingSlug = await prisma.company.findUnique({ where: { slug: baseSlug } });
    const slug = existingSlug ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const derivedDomain =
      parsed.businessEmailDomain?.toLowerCase() || extractDomainFromUrl(parsed.officialWebsite);

    const company = await prisma.company.create({
      data: {
        name: parsed.name,
        slug,
        officialWebsite: parsed.officialWebsite || null,
        businessEmailDomain: derivedDomain,
        industry: parsed.industry,
        location: parsed.location,
        headquarters: parsed.headquarters || null,
        companySize: parsed.companySize || null,
        description: parsed.description,
        registrationNumber: parsed.registrationNumber || null,
        verificationStatus: VerificationStatus.NOT_VERIFIED,
      },
    });

    await recordAuditLog({
      actorUserId: req.auth!.userId,
      actorRole: req.auth!.role,
      action: 'COMPANY_CREATED',
      resourceType: 'Company',
      resourceId: company.id,
      ipAddress: req.ip,
      statusCode: 201,
    });

    return sendSuccess(res, company, 201);
  } catch (err) {
    return next(err);
  }
}

export async function submitCompanyVerification(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    if (
      !([UserRole.RECRUITER, UserRole.ADMIN, UserRole.SUPER_ADMIN] as UserRole[]).includes(
        req.auth!.role
      )
    ) {
      return next(
        Errors.forbidden('Only registered recruiters or administrators can submit company verification.')
      );
    }

    const company = await prisma.company.findFirst({
      where: { id: req.params.id, deletedAt: null },
    });
    if (!company) {
      return next(Errors.notFound('Company not found'));
    }

    const parsed = companyVerificationSchema.parse(req.body);
    let docKey: string | null = null;
    let docUrl: string | null = parsed.registrationDocUrl || null;

    if (req.file) {
      const stored = await storePrivateEvidenceFile({
        buffer: req.file.buffer,
        originalFileName: req.file.originalname,
        mimeType: req.file.mimetype,
        folderSuffix: `company-verifications/${company.id}`,
      });
      docKey = stored.storageKey;
      docUrl = stored.secureUrl;
    }

    const [verification] = await prisma.$transaction([
      prisma.companyVerification.create({
        data: {
          companyId: company.id,
          submittedByUserId: req.auth!.userId,
          status: VerificationStatus.VERIFICATION_PENDING,
          officialEmailUsed: parsed.officialEmailUsed.toLowerCase(),
          domainProofNotes: parsed.domainProofNotes,
          registrationDocUrl: docUrl,
          registrationDocKey: docKey,
        },
      }),
      prisma.company.update({
        where: { id: company.id },
        data: { verificationStatus: VerificationStatus.VERIFICATION_PENDING },
      }),
    ]);

    await createNotification({
      userId: req.auth!.userId,
      type: NotificationType.VERIFICATION_SUBMITTED,
      title: 'Company Verification Submitted',
      message: `Verification request for ${company.name} is pending moderation review.`,
      linkUrl: `/companies/${company.id}`,
    });

    await recordAuditLog({
      actorUserId: req.auth!.userId,
      actorRole: req.auth!.role,
      action: 'COMPANY_VERIFICATION_SUBMITTED',
      resourceType: 'CompanyVerification',
      resourceId: verification.id,
      ipAddress: req.ip,
      statusCode: 201,
    });

    return sendSuccess(res, verification, 201);
  } catch (err) {
    return next(err);
  }
}
