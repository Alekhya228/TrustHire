import { Router } from 'express';
import {
  getAuthMe,
  getAuthStatus,
  issueDevBoundaryToken,
  syncAuthUser,
} from '../controllers/auth.controller';
import { requireAuth, verifyTokenOnly } from '../middleware/auth.middleware';

export const authRouter = Router();

authRouter.get('/status', getAuthStatus);
authRouter.get('/me', requireAuth, getAuthMe);
authRouter.post('/sync', verifyTokenOnly, syncAuthUser);
authRouter.post('/dev-token', issueDevBoundaryToken);
