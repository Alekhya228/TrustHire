import { Router } from 'express';
import {
  createCompany,
  getCompanyById,
  listCompanies,
  submitCompanyVerification,
} from '../controllers/companies.controller';
import { requireAuth } from '../middleware/auth.middleware';
import { evidenceUpload } from '../middleware/upload.middleware';

export const companiesRouter = Router();

companiesRouter.get('/', listCompanies);
companiesRouter.get('/:id', getCompanyById);
companiesRouter.post('/', requireAuth, createCompany);
companiesRouter.post(
  '/:id/verification',
  requireAuth,
  evidenceUpload.single('document'),
  submitCompanyVerification
);
