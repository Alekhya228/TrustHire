import { NextFunction, Request, Response } from 'express';
import {
  prisma,
  NotificationType,
  UserRole,
  VerificationStatus,
} from '@trusthire/database';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { recruiterProfileSchema, recruiterVerificationSchema } from '../validators/schemas';
import { sendSuccess } from '../utils/response';
import { Errors } from '../utils/errors';
import { storePrivateEvidenceFile } from '../config/cloudinary';
import { createNotification } from '../services/notification.service';
import { recordAuditLog } from '../services/audit.service';

export async function getMyRecruiterProfile(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const profile = await prisma.recruiterProfile.findUnique({
      where: { userId: req.auth!.userId },
      include: {
        company: true,
        verifications: { orderBy: { createdAt: 'desc' }, take: 10 },
        opportunities: {
          where: { deletedAt: null },
          orderBy: { createdAt: 'desc' },
          include: { riskAssessments: { orderBy: { assessedAt: 'desc' }, take: 1 } },
        },
      },
    });
    return sendSuccess(res, profile);
  } catch (err) {
    return next(err);
  }
}

export async function upsertRecruiterProfile(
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
      return next(Errors.forbidden('Only recruiter accounts can manage a recruiter profile.'));
    }

    const parsed = recruiterProfileSchema.parse(req.body);
    if (parsed.companyId) {
      const comp = await prisma.company.findFirst({
        where: { id: parsed.companyId, deletedAt: null },
      });
      if (!comp) return next(Errors.notFound('Selected company not found'));
    }

    const profile = await prisma.recruiterProfile.upsert({
      where: { userId: req.auth!.userId },
      create: {
        userId: req.auth!.userId,
        companyId: parsed.companyId ?? null,
        fullName: parsed.fullName,
        professionalEmail: parsed.professionalEmail.toLowerCase(),
        position: parsed.position,
        department: parsed.department || null,
        linkedinUrl: parsed.linkedinUrl || null,
        phone: parsed.phone || null,
        bio: parsed.bio || null,
      },
      update: {
        companyId: parsed.companyId ?? null,
        fullName: parsed.fullName,
        professionalEmail: parsed.professionalEmail.toLowerCase(),
        position: parsed.position,
        department: parsed.department || null,
        linkedinUrl: parsed.linkedinUrl || null,
        phone: parsed.phone || null,
        bio: parsed.bio || null,
      },
      include: { company: true },
    });

    return sendSuccess(res, profile);
  } catch (err) {
    return next(err);
  }
}

export async function getRecruiterById(req: Request, res: Response, next: NextFunction) {
  try {
    const recruiter = await prisma.recruiterProfile.findFirst({
      where: { id: req.params.id, deletedAt: null },
      select: {
        id: true,
        fullName: true,
        position: true,
        department: true,
        linkedinUrl: true,
        bio: true,
        identityVerificationStatus: true,
        companyAssociationStatus: true,
        createdAt: true,
        company: {
          select: {
            id: true,
            name: true,
            slug: true,
            verificationStatus: true,
            industry: true,
          },
        },
        opportunities: {
          where: { deletedAt: null },
          orderBy: { createdAt: 'desc' },
          take: 10,
          select: {
            id: true,
            title: true,
            slug: true,
            employmentType: true,
            location: true,
            moderationStatus: true,
            createdAt: true,
          },
        },
      },
    });
    if (!recruiter) {
      return next(Errors.notFound('Recruiter profile not found'));
    }
    return sendSuccess(res, recruiter);
  } catch (err) {
    return next(err);
  }
}

export async function submitRecruiterVerification(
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
      return next(Errors.forbidden('Only recruiter accounts can submit verification requests.'));
    }

    const recruiter = await prisma.recruiterProfile.findUnique({
      where: { userId: req.auth!.userId },
    });
    if (!recruiter) {
      return next(Errors.badRequest('Create your recruiter profile before requesting verification.'));
    }

    const parsed = recruiterVerificationSchema.parse(req.body);
    let employmentProofKey: string | null = null;
    let employmentProofUrl: string | null = null;

    if (req.file) {
      const stored = await storePrivateEvidenceFile({
        buffer: req.file.buffer,
        originalFileName: req.file.originalname,
        mimeType: req.file.mimetype,
        folderSuffix: `recruiter-verifications/${recruiter.id}`,
      });
      employmentProofKey = stored.storageKey;
      employmentProofUrl = stored.secureUrl;
    }

    const targetCompanyId = parsed.companyId ?? recruiter.companyId ?? null;

    const [verification] = await prisma.$transaction([
      prisma.recruiterVerification.create({
        data: {
          recruiterId: recruiter.id,
          companyId: targetCompanyId,
          status: VerificationStatus.VERIFICATION_PENDING,
          employmentProofKey,
          employmentProofUrl,
          workEmailVerified: parsed.workEmailVerified ?? req.auth!.emailVerified,
          notes: parsed.notes,
        },
      }),
      prisma.recruiterProfile.update({
        where: { id: recruiter.id },
        data: {
          ...(targetCompanyId ? { companyId: targetCompanyId } : {}),
          identityVerificationStatus: VerificationStatus.VERIFICATION_PENDING,
          companyAssociationStatus: targetCompanyId
            ? VerificationStatus.VERIFICATION_PENDING
            : VerificationStatus.NOT_VERIFIED,
        },
      }),
    ]);

    await createNotification({
      userId: req.auth!.userId,
      type: NotificationType.VERIFICATION_SUBMITTED,
      title: 'Recruiter Verification Submitted',
      message: 'Your identity and company association documents are pending admin review.',
      linkUrl: '/recruiter',
    });

    await recordAuditLog({
      actorUserId: req.auth!.userId,
      actorRole: req.auth!.role,
      action: 'RECRUITER_VERIFICATION_SUBMITTED',
      resourceType: 'RecruiterVerification',
      resourceId: verification.id,
      ipAddress: req.ip,
      statusCode: 201,
    });

    return sendSuccess(res, verification, 201);
  } catch (err) {
    return next(err);
  }
}
