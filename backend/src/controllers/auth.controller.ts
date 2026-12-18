import crypto from 'node:crypto';
import { NextFunction, Request, Response } from 'express';
import { prisma, NotificationType, UserRole } from '@trusthire/database';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { authSyncSchema, devTokenSchema } from '../validators/schemas';
import { sendSuccess } from '../utils/response';
import { Errors } from '../utils/errors';
import { env, isFirebaseAdminConfigured } from '../config/env';
import { issueLocalDevToken } from '../config/firebase';
import { createNotification } from '../services/notification.service';
import { recordAuditLog } from '../services/audit.service';

export async function getAuthMe(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.auth) {
      return next(Errors.unauthorized());
    }
    const user = await prisma.user.findUnique({
      where: { id: req.auth.userId },
      include: {
        profile: true,
        recruiterProfile: {
          include: {
            company: {
              select: { id: true, name: true, slug: true, verificationStatus: true },
            },
          },
        },
      },
    });
    if (!user) {
      return next(Errors.notFound('User account not found'));
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    return sendSuccess(res, {
      ...user,
      authMode: isFirebaseAdminConfigured ? 'firebase' : 'local-dev-boundary',
    });
  } catch (err) {
    return next(err);
  }
}

export async function syncAuthUser(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.verifiedToken) {
      return next(Errors.unauthorized('Verified identity token required'));
    }
    const parsed = authSyncSchema.parse(req.body);
    const { uid, email, emailVerified } = req.verifiedToken;

    const existing = await prisma.user.findFirst({
      where: {
        OR: [{ firebaseUid: uid }, { email }],
      },
      include: { profile: true, recruiterProfile: true },
    });

    if (existing) {
      const updated = await prisma.user.update({
        where: { id: existing.id },
        data: {
          firebaseUid: uid,
          emailVerified: existing.emailVerified || emailVerified,
          lastLoginAt: new Date(),
        },
        include: { profile: true, recruiterProfile: true },
      });
      return sendSuccess(res, updated, 200);
    }

    // Security rule: public sign-up may only create JOB_SEEKER or RECRUITER
    const roleToAssign =
      parsed.accountType === 'RECRUITER' ? UserRole.RECRUITER : UserRole.JOB_SEEKER;

    const created = await prisma.user.create({
      data: {
        firebaseUid: uid,
        email,
        fullName: parsed.fullName,
        role: roleToAssign,
        emailVerified,
        lastLoginAt: new Date(),
        profile: {
          create: {
            phone: parsed.phone || null,
            location: parsed.location || null,
            universityOrOrg: parsed.universityOrOrg || null,
          },
        },
      },
      include: { profile: true, recruiterProfile: true },
    });

    await createNotification({
      userId: created.id,
      type: NotificationType.REGISTRATION_SUCCESS,
      title: 'Welcome to TrustHire',
      message:
        roleToAssign === UserRole.RECRUITER
          ? 'Your recruiter account is ready. Complete your recruiter profile and company verification to publish verified listings.'
          : 'Your account is active. You can verify opportunities, save trusted roles, and submit fraud reports with private evidence.',
      linkUrl: roleToAssign === UserRole.RECRUITER ? '/recruiter' : '/dashboard',
    });

    await recordAuditLog({
      actorUserId: created.id,
      actorRole: created.role,
      action: 'USER_REGISTERED_SYNC',
      resourceType: 'User',
      resourceId: created.id,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
      statusCode: 201,
    });

    return sendSuccess(res, created, 201);
  } catch (err) {
    return next(err);
  }
}

export async function issueDevBoundaryToken(req: Request, res: Response, next: NextFunction) {
  try {
    if (!env.localAuth.enabled || isFirebaseAdminConfigured) {
      return next(
        Errors.forbidden(
          'Local dev boundary auth is disabled when Firebase Admin is configured or in production.'
        )
      );
    }

    const parsed = devTokenSchema.parse(req.body);
    const normalizedEmail = parsed.email.toLowerCase();

    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    const uid = existingUser
      ? existingUser.firebaseUid
      : `dev-uid-${crypto.createHash('sha256').update(normalizedEmail).digest('hex').slice(0, 20)}`;

    const token = issueLocalDevToken({
      uid,
      email: normalizedEmail,
      name: existingUser?.fullName || parsed.fullName || normalizedEmail.split('@')[0],
      emailVerified: true,
    });

    return sendSuccess(res, {
      token,
      uid,
      email: normalizedEmail,
      existingAccount: Boolean(existingUser),
      provider: 'local-dev-boundary',
      notice:
        'Local development auth boundary active. Configure Firebase credentials for production authentication.',
    });
  } catch (err) {
    return next(err);
  }
}

export async function getAuthStatus(_req: Request, res: Response) {
  return sendSuccess(res, {
    firebaseAdminConfigured: isFirebaseAdminConfigured,
    localDevBoundaryEnabled: env.localAuth.enabled && !isFirebaseAdminConfigured,
    authMode: isFirebaseAdminConfigured
      ? 'firebase'
      : env.localAuth.enabled
      ? 'evaluation-boundary'
      : 'unconfigured',
  });
}
