import { NextFunction, Response } from 'express';
import {
  prisma,
  CommentVisibility,
  EvidenceType,
  NotificationType,
  ReportPriority,
  ReportStatus,
  UserRole,
} from '@trusthire/database';
import crypto from 'node:crypto';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { createFraudReportSchema, reportCommentSchema } from '../validators/schemas';
import { parsePagination, sendSuccess } from '../utils/response';
import { Errors } from '../utils/errors';
import { sha256Hex, validateMagicBytes } from '../utils/sanitize';
import {
  getCloudinarySignedDownloadUrl,
  readLocalPrivateFile,
  storePrivateEvidenceFile,
} from '../config/cloudinary';
import { createNotification } from '../services/notification.service';
import { recordAuditLog } from '../services/audit.service';

function generateReportCode(): string {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `TR-${year}-${suffix}`;
}

function isAdminRole(role: UserRole): boolean {
  return role === UserRole.ADMIN || role === UserRole.SUPER_ADMIN;
}

export async function createFraudReport(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const parsed = createFraudReportSchema.parse(req.body);
    const reporterId = req.auth!.userId;

    // Duplicate reporting detection (same reporter + category + company within 48h or identical content hash)
    const duplicateHash = sha256Hex(
      `${parsed.category}|${parsed.companyNameReported}|${parsed.advertisementUrl || ''}`
    );

    const existingDuplicateBySameUser = await prisma.fraudReport.findFirst({
      where: {
        reporterId,
        duplicateHash,
        deletedAt: null,
        createdAt: { gte: new Date(Date.now() - 48 * 60 * 60 * 1000) },
      },
    });

    if (existingDuplicateBySameUser) {
      return next(
        Errors.conflict(
          `You already submitted a matching report (${existingDuplicateBySameUser.reportCode}) within the last 48 hours. You can attach additional evidence directly to that report.`,
          { existingReportId: existingDuplicateBySameUser.id, reportCode: existingDuplicateBySameUser.reportCode }
        )
      );
    }

    const priorCommunityReport = await prisma.fraudReport.findFirst({
      where: { duplicateHash, deletedAt: null },
      orderBy: { createdAt: 'asc' },
    });

    let matchedCompanyId = parsed.companyId ?? null;
    if (!matchedCompanyId) {
      const comp = await prisma.company.findFirst({
        where: { name: { equals: parsed.companyNameReported, mode: 'insensitive' }, deletedAt: null },
      });
      matchedCompanyId = comp?.id ?? null;
    }

    const highSeverityCategories = new Set([
      'REGISTRATION_FEE_SCAM',
      'TRAINING_FEE_SCAM',
      'SENSITIVE_INFO_REQUEST',
      'FAKE_OFFER_LETTER',
    ]);
    const priority = highSeverityCategories.has(parsed.category)
      ? ReportPriority.HIGH
      : ReportPriority.MEDIUM;

    const report = await prisma.fraudReport.create({
      data: {
        reportCode: generateReportCode(),
        reporterId,
        companyId: matchedCompanyId,
        recruiterId: parsed.recruiterId ?? null,
        opportunityId: parsed.opportunityId ?? null,
        category: parsed.category,
        companyNameReported: parsed.companyNameReported,
        recruiterDetailsReported: parsed.recruiterDetailsReported || null,
        advertisementUrl: parsed.advertisementUrl || null,
        description: parsed.description,
        incidentDate: new Date(parsed.incidentDate),
        status: ReportStatus.SUBMITTED,
        priority,
        duplicateHash,
        duplicateOfReportId: priorCommunityReport?.id ?? null,
      },
    });

    await createNotification({
      userId: reporterId,
      type: NotificationType.REPORT_SUBMITTED,
      title: `Report ${report.reportCode} Received`,
      message: `Your fraud report regarding ${report.companyNameReported} has been logged for confidential moderator review.`,
      linkUrl: `/reports/${report.id}`,
    });

    await recordAuditLog({
      actorUserId: reporterId,
      actorRole: req.auth!.role,
      action: 'FRAUD_REPORT_SUBMITTED',
      resourceType: 'FraudReport',
      resourceId: report.id,
      ipAddress: req.ip,
      statusCode: 201,
      details: { reportCode: report.reportCode, category: report.category },
    });

    return sendSuccess(
      res,
      {
        report,
        corroboratedWithExistingReport: Boolean(priorCommunityReport),
      },
      201
    );
  } catch (err) {
    return next(err);
  }
}

export async function listMyReports(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const { page, limit, skip } = parsePagination(req.query as Record<string, unknown>);
    const where = { reporterId: req.auth!.userId, deletedAt: null };

    const [total, reports] = await Promise.all([
      prisma.fraudReport.count({ where }),
      prisma.fraudReport.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: {
          company: { select: { id: true, name: true, verificationStatus: true } },
          opportunity: { select: { id: true, title: true, slug: true } },
          _count: { select: { evidenceFiles: true, comments: true } },
        },
      }),
    ]);

    return sendSuccess(res, reports, 200, {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getReportById(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const report = await prisma.fraudReport.findFirst({
      where: { id: req.params.id, deletedAt: null },
      include: {
        company: { select: { id: true, name: true, verificationStatus: true } },
        opportunity: { select: { id: true, title: true, slug: true, moderationStatus: true } },
        evidenceFiles: {
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            evidenceType: true,
            originalFileName: true,
            mimeType: true,
            fileSizeBytes: true,
            storageProvider: true,
            sha256Hash: true,
            isSensitive: true,
            reviewNotes: true,
            createdAt: true,
          },
        },
        comments: {
          where: isAdminRole(req.auth!.role)
            ? {}
            : { visibility: { in: [CommentVisibility.REPORTER_AND_ADMIN, CommentVisibility.PUBLIC_MODERATED] } },
          orderBy: { createdAt: 'asc' },
          include: {
            author: { select: { id: true, fullName: true, role: true } },
          },
        },
      },
    });

    if (!report) return next(Errors.notFound('Report not found'));

    const isOwner = report.reporterId === req.auth!.userId;
    if (!isOwner && !isAdminRole(req.auth!.role)) {
      return next(Errors.forbidden('Evidence and report details are private to the reporter and moderators.'));
    }

    return sendSuccess(res, report);
  } catch (err) {
    return next(err);
  }
}

export async function uploadReportEvidence(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const report = await prisma.fraudReport.findFirst({
      where: { id: req.params.id, deletedAt: null },
    });
    if (!report) return next(Errors.notFound('Report not found'));

    if (report.reporterId !== req.auth!.userId && !isAdminRole(req.auth!.role)) {
      return next(Errors.forbidden('Only the reporter or a moderator can upload evidence to this report.'));
    }

    if (!req.file) {
      return next(Errors.badRequest('Evidence file is required (field name: file)'));
    }

    if (!validateMagicBytes(req.file.mimetype, req.file.buffer)) {
      return next(
        Errors.badRequest(
          'File content does not match its declared MIME type. Upload a valid PNG, JPEG, WEBP, or PDF.'
        )
      );
    }

    const rawType = typeof req.body.evidenceType === 'string' ? req.body.evidenceType : 'OTHER';
    const evidenceType = Object.values(EvidenceType).includes(rawType as EvidenceType)
      ? (rawType as EvidenceType)
      : EvidenceType.OTHER;

    const stored = await storePrivateEvidenceFile({
      buffer: req.file.buffer,
      originalFileName: req.file.originalname,
      mimeType: req.file.mimetype,
      folderSuffix: `reports/${report.reportCode}`,
    });

    const evidence = await prisma.reportEvidence.create({
      data: {
        reportId: report.id,
        uploadedByUserId: req.auth!.userId,
        evidenceType,
        originalFileName: req.file.originalname.slice(0, 180),
        mimeType: req.file.mimetype,
        fileSizeBytes: req.file.size,
        storageProvider: stored.storageProvider,
        storageKey: stored.storageKey,
        secureUrl: stored.secureUrl,
        sha256Hash: stored.sha256Hash,
        isSensitive: true,
        accessRestricted: true,
      },
    });

    await recordAuditLog({
      actorUserId: req.auth!.userId,
      actorRole: req.auth!.role,
      action: 'REPORT_EVIDENCE_UPLOADED',
      resourceType: 'ReportEvidence',
      resourceId: evidence.id,
      ipAddress: req.ip,
      statusCode: 201,
      details: { reportId: report.id, mimeType: evidence.mimeType, sha256Hash: evidence.sha256Hash },
    });

    return sendSuccess(res, evidence, 201);
  } catch (err) {
    return next(err);
  }
}

export async function accessReportEvidence(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const evidence = await prisma.reportEvidence.findUnique({
      where: { id: req.params.evidenceId },
      include: { report: true },
    });

    if (!evidence || evidence.reportId !== req.params.id) {
      return next(Errors.notFound('Evidence file not found'));
    }

    const isOwner = evidence.report.reporterId === req.auth!.userId;
    if (!isOwner && !isAdminRole(req.auth!.role)) {
      return next(Errors.forbidden('Unauthorized access to restricted evidence file.'));
    }

    await recordAuditLog({
      actorUserId: req.auth!.userId,
      actorRole: req.auth!.role,
      action: 'REPORT_EVIDENCE_ACCESSED',
      resourceType: 'ReportEvidence',
      resourceId: evidence.id,
      ipAddress: req.ip,
      statusCode: 200,
    });

    if (evidence.storageProvider === 'CLOUDINARY') {
      const signedUrl = getCloudinarySignedDownloadUrl(evidence.storageKey, evidence.mimeType);
      return sendSuccess(res, { accessType: 'SIGNED_URL', signedUrl, expiresInSeconds: 300 });
    }

    const fileBuffer = await readLocalPrivateFile(evidence.storageKey);
    res.setHeader('Content-Type', evidence.mimeType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${evidence.originalFileName.replace(/"/g, '')}"`
    );
    return res.send(fileBuffer);
  } catch (err) {
    return next(err);
  }
}

export async function addReportComment(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const report = await prisma.fraudReport.findFirst({
      where: { id: req.params.id, deletedAt: null },
    });
    if (!report) return next(Errors.notFound('Report not found'));

    const isOwner = report.reporterId === req.auth!.userId;
    const isAdmin = isAdminRole(req.auth!.role);
    if (!isOwner && !isAdmin) {
      return next(Errors.forbidden('Not authorized to comment on this report'));
    }

    const parsed = reportCommentSchema.parse(req.body);
    const visibility =
      isAdmin && parsed.visibility
        ? parsed.visibility
        : CommentVisibility.REPORTER_AND_ADMIN;

    const comment = await prisma.reportComment.create({
      data: {
        reportId: report.id,
        authorId: req.auth!.userId,
        visibility,
        content: parsed.content,
        isAppealNote: Boolean(parsed.isAppealNote),
      },
      include: {
        author: { select: { id: true, fullName: true, role: true } },
      },
    });

    return sendSuccess(res, comment, 201);
  } catch (err) {
    return next(err);
  }
}
