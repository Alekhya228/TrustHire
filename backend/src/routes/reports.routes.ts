import { Router } from 'express';
import {
  accessReportEvidence,
  addReportComment,
  createFraudReport,
  getReportById,
  listMyReports,
  uploadReportEvidence,
} from '../controllers/reports.controller';
import { requireAuth } from '../middleware/auth.middleware';
import { evidenceUpload } from '../middleware/upload.middleware';
import { reportSubmissionLimiter } from '../middleware/rateLimit.middleware';

export const reportsRouter = Router();

reportsRouter.use(requireAuth);

reportsRouter.post('/', reportSubmissionLimiter, createFraudReport);
reportsRouter.get('/my', listMyReports);
reportsRouter.get('/:id', getReportById);
reportsRouter.post('/:id/evidence', evidenceUpload.single('file'), uploadReportEvidence);
reportsRouter.get('/:id/evidence/:evidenceId/access', accessReportEvidence);
reportsRouter.post('/:id/comments', addReportComment);
