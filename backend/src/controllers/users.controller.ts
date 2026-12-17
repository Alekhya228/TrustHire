import { NextFunction, Response } from 'express';
import { prisma, VerificationStatus, WarningStatus } from '@trusthire/database';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { updateProfileSchema } from '../validators/schemas';
import { sendSuccess } from '../utils/response';
import { Errors } from '../utils/errors';

export async function getUserProfile(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.auth!.userId },
      include: {
        profile: true,
        recruiterProfile: true,
      },
    });
    if (!user) return next(Errors.notFound('User profile not found'));
    return sendSuccess(res, user);
  } catch (err) {
    return next(err);
  }
}

export async function updateUserProfile(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const parsed = updateProfileSchema.parse(req.body);
    const userId = req.auth!.userId;

    const updated = await prisma.user.update({
      where: { id: userId },
      data: {
        ...(parsed.fullName ? { fullName: parsed.fullName } : {}),
        profile: {
          upsert: {
            create: {
              phone: parsed.phone ?? null,
              location: parsed.location ?? null,
              universityOrOrg: parsed.universityOrOrg ?? null,
              headline: parsed.headline ?? null,
              bio: parsed.bio ?? null,
              linkedinUrl: parsed.linkedinUrl || null,
              preferredIndustries: parsed.preferredIndustries ?? [],
            },
            update: {
              ...(parsed.phone !== undefined ? { phone: parsed.phone } : {}),
              ...(parsed.location !== undefined ? { location: parsed.location } : {}),
              ...(parsed.universityOrOrg !== undefined
                ? { universityOrOrg: parsed.universityOrOrg }
                : {}),
              ...(parsed.headline !== undefined ? { headline: parsed.headline } : {}),
              ...(parsed.bio !== undefined ? { bio: parsed.bio } : {}),
              ...(parsed.linkedinUrl !== undefined
                ? { linkedinUrl: parsed.linkedinUrl || null }
                : {}),
              ...(parsed.preferredIndustries !== undefined
                ? { preferredIndustries: parsed.preferredIndustries }
                : {}),
            },
          },
        },
      },
      include: { profile: true, recruiterProfile: true },
    });

    return sendSuccess(res, updated);
  } catch (err) {
    return next(err);
  }
}

export async function getUserDashboard(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const userId = req.auth!.userId;

    const [
      submittedOpportunitiesCount,
      savedOpportunitiesCount,
      reportsSubmitted,
      recentOpportunities,
      recommendedCompanies,
      latestWarnings,
      unreadNotificationsCount,
    ] = await Promise.all([
      prisma.jobOpportunity.count({
        where: { submittedByUserId: userId, deletedAt: null },
      }),
      prisma.savedOpportunity.count({
        where: { userId },
      }),
      prisma.fraudReport.findMany({
        where: { reporterId: userId, deletedAt: null },
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: {
          id: true,
          reportCode: true,
          category: true,
          companyNameReported: true,
          status: true,
          priority: true,
          createdAt: true,
        },
      }),
      prisma.jobOpportunity.findMany({
        where: { deletedAt: null },
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: {
          company: { select: { id: true, name: true, verificationStatus: true } },
          riskAssessments: { orderBy: { assessedAt: 'desc' }, take: 1 },
        },
      }),
      prisma.company.findMany({
        where: { verificationStatus: VerificationStatus.VERIFIED, deletedAt: null },
        orderBy: { lastVerifiedAt: 'desc' },
        take: 4,
        select: {
          id: true,
          name: true,
          slug: true,
          industry: true,
          location: true,
          verificationStatus: true,
          _count: { select: { opportunities: true } },
        },
      }),
      prisma.communityWarning.findMany({
        where: { status: WarningStatus.ACTIVE },
        orderBy: { publishedAt: 'desc' },
        take: 4,
        select: {
          id: true,
          title: true,
          severity: true,
          warningType: true,
          summary: true,
          publishedAt: true,
        },
      }),
      prisma.notification.count({
        where: { userId, isRead: false },
      }),
    ]);

    const totalReportsCount = await prisma.fraudReport.count({
      where: { reporterId: userId, deletedAt: null },
    });

    return sendSuccess(res, {
      metrics: {
        opportunitiesChecked: submittedOpportunitiesCount,
        savedOpportunities: savedOpportunitiesCount,
        reportsSubmitted: totalReportsCount,
        unreadNotifications: unreadNotificationsCount,
      },
      reportStatuses: reportsSubmitted,
      recentActivities: recentOpportunities,
      recommendedCompanies,
      latestWarnings,
    });
  } catch (err) {
    return next(err);
  }
}

export async function listNotifications(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const unreadOnly = req.query.unreadOnly === 'true';
    const items = await prisma.notification.findMany({
      where: {
        userId: req.auth!.userId,
        ...(unreadOnly ? { isRead: false } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    const unreadCount = await prisma.notification.count({
      where: { userId: req.auth!.userId, isRead: false },
    });
    return sendSuccess(res, { items, unreadCount });
  } catch (err) {
    return next(err);
  }
}

export async function markNotificationRead(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const notif = await prisma.notification.findUnique({
      where: { id: req.params.id },
    });
    if (!notif || notif.userId !== req.auth!.userId) {
      return next(Errors.notFound('Notification not found'));
    }
    const updated = await prisma.notification.update({
      where: { id: notif.id },
      data: { isRead: true, readAt: new Date() },
    });
    return sendSuccess(res, updated);
  } catch (err) {
    return next(err);
  }
}

export async function markAllNotificationsRead(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    await prisma.notification.updateMany({
      where: { userId: req.auth!.userId, isRead: false },
      data: { isRead: true, readAt: new Date() },
    });
    return sendSuccess(res, { updated: true });
  } catch (err) {
    return next(err);
  }
}
