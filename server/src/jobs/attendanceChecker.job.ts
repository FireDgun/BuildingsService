import cron from 'node-cron';
import { getMasterDb, getTenantDb } from '../config/db.js';
import { TenantSchema } from '../models/master/tenant.model.js';
import { getTenantModel } from '../models/getModel.js';
import { createNotification } from '../services/notification.service.js';
import { logger } from '../utils/logger.js';

export function startAttendanceCheckerJob() {
  // Run every day at 10:00 AM (check if workers checked in)
  cron.schedule('0 10 * * 0-4', async () => {
    logger.info('Running attendance checker job...');

    try {
      const masterDb = getMasterDb();
      const TenantModel =
        masterDb.models.Tenant || masterDb.model('Tenant', TenantSchema);
      const tenants = await TenantModel.find({ isActive: true });

      for (const tenant of tenants) {
        try {
          const tenantDb = getTenantDb(tenant.dbName);
          const User = getTenantModel(tenantDb, 'User');
          const QRScan = getTenantModel(tenantDb, 'QRScan');

          // Get all active maintenance workers
          const workers = await User.find({
            role: 'maintenance_worker',
            isActive: true,
          });

          const today = new Date();
          today.setHours(0, 0, 0, 0);

          for (const worker of workers) {
            // Check if worker has a check-in today
            const todayScan = await QRScan.findOne({
              scannedBy: worker._id,
              scannedAt: { $gte: today },
              scanType: 'check_in',
            });

            if (!todayScan) {
              // Worker hasn't checked in - notify management
              const managers = await User.find({
                role: { $in: ['management_company', 'committee'] },
                isActive: true,
                buildingId: worker.buildingId,
              });

              for (const manager of managers) {
                await createNotification(tenantDb, {
                  userId: manager._id.toString(),
                  type: 'attendance_alert',
                  title: 'התראת נוכחות',
                  body: `${worker.firstName} ${worker.lastName} לא ביצע/ה סריקת כניסה היום`,
                  data: { workerId: worker._id },
                  channels: ['in_app', 'push'],
                });
              }

              logger.info(
                `Tenant ${tenant.name}: Worker ${worker.firstName} ${worker.lastName} missing check-in`
              );
            }
          }
        } catch (err: any) {
          logger.error(`Attendance check failed for tenant ${tenant.name}: ${err.message}`);
        }
      }
    } catch (err: any) {
      logger.error(`Attendance checker job error: ${err.message}`);
    }
  });

  logger.info('Attendance checker job scheduled (Sun-Thu at 10:00 AM)');
}
