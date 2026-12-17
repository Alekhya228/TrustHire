import { Router } from 'express';
import { UserRole } from '@trusthire/database';
import {
  decideVerification,
  getAdminDashboard,
  issueWarning,
  listAdminOpportunities,
  listAdminReports,
  listAdminVerifications,
  listAuditLogs,
  listFraudRules,
  listPlatformSettings,
  listUsersAdmin,
  moderateOpportunity,
  updateAdminReportStatus,
  updateFraudRule,
  updatePlatformSetting,
  updateUserAccountStatus,
  updateUserRoleSuperAdmin,
  updateWarning,
} from '../controllers/admin.controller';
import { requireAuth, requireRole } from '../middleware/auth.middleware';

export const adminRouter = Router();

adminRouter.use(requireAuth, requireRole(UserRole.ADMIN, UserRole.SUPER_ADMIN));

adminRouter.get('/dashboard', getAdminDashboard);
adminRouter.get('/reports', listAdminReports);
adminRouter.patch('/reports/:id/status', updateAdminReportStatus);
adminRouter.get('/verifications', listAdminVerifications);
adminRouter.patch('/verifications/:id', decideVerification);
adminRouter.get('/opportunities', listAdminOpportunities);
adminRouter.patch('/opportunities/:id/moderation', moderateOpportunity);
adminRouter.post('/warnings', issueWarning);
adminRouter.patch('/warnings/:id', updateWarning);
adminRouter.get('/users', listUsersAdmin);
adminRouter.patch('/users/:id/status', updateUserAccountStatus);
adminRouter.get('/audit-logs', listAuditLogs);

// SUPER_ADMIN exclusive governance endpoints
adminRouter.patch(
  '/users/:id/role',
  requireRole(UserRole.SUPER_ADMIN),
  updateUserRoleSuperAdmin
);
adminRouter.get('/rules', requireRole(UserRole.SUPER_ADMIN), listFraudRules);
adminRouter.put('/rules/:id', requireRole(UserRole.SUPER_ADMIN), updateFraudRule);
adminRouter.get('/settings', requireRole(UserRole.SUPER_ADMIN), listPlatformSettings);
adminRouter.put('/settings/:key', requireRole(UserRole.SUPER_ADMIN), updatePlatformSetting);
