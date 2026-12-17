import { Router } from 'express';
import {
  getMyRecruiterProfile,
  getRecruiterById,
  submitRecruiterVerification,
  upsertRecruiterProfile,
} from '../controllers/recruiters.controller';
import { requireAuth } from '../middleware/auth.middleware';
import { evidenceUpload } from '../middleware/upload.middleware';

export const recruitersRouter = Router();

recruitersRouter.get('/me', requireAuth, getMyRecruiterProfile);
recruitersRouter.post('/profile', requireAuth, upsertRecruiterProfile);
recruitersRouter.post(
  '/verification',
  requireAuth,
  evidenceUpload.single('document'),
  submitRecruiterVerification
);
recruitersRouter.get('/:id', getRecruiterById);
