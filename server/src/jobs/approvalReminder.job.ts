import cron from 'node-cron';
import { getMasterDb, getTenantDb } from '../config/db.js';
import { TenantSchema } from '../models/master/tenant.model.js';
import { getTenantModel } from '../models/getModel.js';
import { sendBulkNotifications } from '../services/notification.service.js';
import { logger } from '../utils/logger.js';

export function startApprovalReminderJob() {
  // Run every day at 8:00 AM
  cron.schedule('0 8 * * *', async () => {
    logger.info('Running approval reminder job...');

    try {
      const masterDb = getMasterDb();
      const TenantModel =
        masterDb.models.Tenant || masterDb.model('Tenant', TenantSchema);
      const tenants = await TenantModel.find({ isActive: true });

      for (const tenant of tenants) {
        try {
          const tenantDb = getTenantDb(tenant.dbName);
          const BuildingApproval = getTenantModel(tenantDb, 'BuildingApproval');
          const User = getTenantModel(tenantDb, 'User');

          // Find approvals due within 7 days
          const sevenDaysFromNow = new Date();
          sevenDaysFromNow.setDate(sevenDaysFromNow.getDate() + 7);

          const upcomingApprovals = await BuildingApproval.find({
            status: { $ne: 'completed' },
            nextDueDate: { $lte: sevenDaysFromNow, $gte: new Date() },
          });

          if (upcomingApprovals.length === 0) continue;

          // Get management users
          const managers = await User.find({
            role: { $in: ['management_company', 'committee'] },
            isActive: true,
          });

          const managerIds = managers.map((m: any) => m._id.toString());

          for (const approval of upcomingApprovals) {
            const daysUntilDue = Math.ceil(
              (new Date(approval.nextDueDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
            );

            await sendBulkNotifications(tenantDb, managerIds, {
              type: 'approval_reminder',
              title: 'תזכורת אישור/בדיקה',
              body: `${approval.title} - נדרש תוך ${daysUntilDue} ימים`,
              data: { approvalId: approval._id },
              channels: ['in_app'],
            });
          }

          // Find overdue approvals
          const overdueApprovals = await BuildingApproval.find({
            status: { $ne: 'completed' },
            nextDueDate: { $lt: new Date() },
          });

          for (const approval of overdueApprovals) {
            await sendBulkNotifications(tenantDb, managerIds, {
              type: 'approval_overdue',
              title: 'אישור/בדיקה באיחור!',
              body: `${approval.title} - עבר את המועד!`,
              data: { approvalId: approval._id },
              channels: ['in_app', 'push'],
            });
          }

          logger.info(
            `Tenant ${tenant.name}: ${upcomingApprovals.length} upcoming, ${overdueApprovals.length} overdue approvals`
          );
        } catch (err: any) {
          logger.error(`Approval reminder failed for tenant ${tenant.name}: ${err.message}`);
        }
      }
    } catch (err: any) {
      logger.error(`Approval reminder job error: ${err.message}`);
    }
  });

  logger.info('Approval reminder job scheduled (daily at 8:00 AM)');
}
