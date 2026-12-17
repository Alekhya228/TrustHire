import { Router } from 'express';
import {
  getUserDashboard,
  getUserProfile,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  updateUserProfile,
} from '../controllers/users.controller';
import { requireAuth } from '../middleware/auth.middleware';

export const usersRouter = Router();

usersRouter.use(requireAuth);

usersRouter.get('/profile', getUserProfile);
usersRouter.put('/profile', updateUserProfile);
usersRouter.get('/dashboard', getUserDashboard);
usersRouter.get('/notifications', listNotifications);
usersRouter.patch('/notifications/read-all', markAllNotificationsRead);
usersRouter.patch('/notifications/:id/read', markNotificationRead);
