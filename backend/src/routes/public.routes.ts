import { NextFunction, Request, Response, Router } from 'express';
import {
  prisma,
  ReportStatus,
  VerificationStatus,
  WarningStatus,
} from '@trusthire/database';
import { sendSuccess } from '../utils/response';
import { isCloudinaryConfigured, isFirebaseAdminConfigured } from '../config/env';

export const publicRouter = Router();

publicRouter.get('/health', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return sendSuccess(res, {
      status: 'healthy',
      database: 'connected',
      firebaseConfigured: isFirebaseAdminConfigured,
      cloudinaryConfigured: isCloudinaryConfigured,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return next(err);
  }
});

publicRouter.get('/stats/public', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const [
      verifiedCompanies,
      verifiedRecruiters,
      opportunitiesChecked,
      activeWarnings,
      confirmedScamsPrevented,
      totalReports,
    ] = await Promise.all([
      prisma.company.count({
        where: { verificationStatus: VerificationStatus.VERIFIED, deletedAt: null },
      }),
      prisma.recruiterProfile.count({
        where: { identityVerificationStatus: VerificationStatus.VERIFIED, deletedAt: null },
      }),
      prisma.jobOpportunity.count({ where: { deletedAt: null } }),
      prisma.communityWarning.count({ where: { status: WarningStatus.ACTIVE } }),
      prisma.fraudReport.count({
        where: {
          deletedAt: null,
          status: { in: [ReportStatus.CONFIRMED_VIOLATION, ReportStatus.RESOLVED] },
        },
      }),
      prisma.fraudReport.count({ where: { deletedAt: null } }),
    ]);

    return sendSuccess(res, {
      verifiedCompanies,
      verifiedRecruiters,
      opportunitiesChecked,
      activeWarnings,
      confirmedScamsPrevented,
      totalReports,
      source: 'postgresql_live',
    });
  } catch (err) {
    return next(err);
  }
});

publicRouter.get('/warnings', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const category = typeof req.query.category === 'string' ? req.query.category : '';

    const [warnings, categoryCounts] = await Promise.all([
      prisma.communityWarning.findMany({
        where: {
          status: WarningStatus.ACTIVE,
          ...(category ? { warningType: category } : {}),
        },
        orderBy: { publishedAt: 'desc' },
        take: 30,
        include: {
          company: { select: { id: true, name: true, slug: true, verificationStatus: true } },
          opportunity: { select: { id: true, title: true, slug: true } },
        },
      }),
      prisma.fraudReport.groupBy({
        by: ['category'],
        where: { deletedAt: null },
        _count: { _all: true },
      }),
    ]);

    return sendSuccess(res, {
      warnings,
      aggregatedReportStats: categoryCounts.map((c) => ({
        category: c.category,
        count: c._count._all,
      })),
    });
  } catch (err) {
    return next(err);
  }
});
