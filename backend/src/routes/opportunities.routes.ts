import { Router } from 'express';
import {
  analyzeOpportunity,
  createOpportunity,
  getOpportunityById,
  listOpportunities,
  listSavedOpportunities,
  toggleSaveOpportunity,
} from '../controllers/opportunities.controller';
import { optionalAuth, requireAuth } from '../middleware/auth.middleware';

export const opportunitiesRouter = Router();

opportunitiesRouter.get('/saved/list', requireAuth, listSavedOpportunities);
opportunitiesRouter.get('/', optionalAuth, listOpportunities);
opportunitiesRouter.get('/:id', optionalAuth, getOpportunityById);
opportunitiesRouter.post('/', requireAuth, createOpportunity);
opportunitiesRouter.post('/:id/analyze', requireAuth, analyzeOpportunity);
opportunitiesRouter.post('/:id/save', requireAuth, toggleSaveOpportunity);
