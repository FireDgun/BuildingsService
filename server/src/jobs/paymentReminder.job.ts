import cron from 'node-cron';
import { getMasterDb, getTenantDb } from '../config/db.js';
import { TenantSchema } from '../models/master/tenant.model.js';
import { getTenantModel } from '../models/getModel.js';
import { createNotification } from '../services/notification.service.js';
import { sendEmail, buildPaymentReminderEmail } from '../services/email.service.js';
import { logger } from '../utils/logger.js';

export function startPaymentReminderJob() {
  // Run every day at 9:00 AM
  cron.schedule('0 9 * * *', async () => {
    logger.info('Running payment reminder job...');

    try {
      const masterDb = getMasterDb();
      const TenantModel =
        masterDb.models.Tenant || masterDb.model('Tenant', TenantSchema);
      const tenants = await TenantModel.find({ isActive: true });

      for (const tenant of tenants) {
        try {
          const tenantDb = getTenantDb(tenant.dbName);
          const Payment = getTenantModel(tenantDb, 'Payment');
          const User = getTenantModel(tenantDb, 'User');

          // Find pending payments due within 3 days
          const threeDaysFromNow = new Date();
          threeDaysFromNow.setDate(threeDaysFromNow.getDate() + 3);

          const upcomingPayments = await Payment.find({
            status: 'pending',
            dueDate: { $lte: threeDaysFromNow, $gte: new Date() },
          });

          for (const payment of upcomingPayments) {
            const user = await User.findById(payment.userId);
            if (!user) continue;

            // In-app notification
            await createNotification(tenantDb, {
              userId: payment.userId.toString(),
              type: 'payment_reminder',
              title: 'תזכורת תשלום',
              body: `תשלום בסך ${payment.amount} ₪ צפוי ב-${new Date(payment.dueDate).toLocaleDateString('he-IL')}`,
              data: { paymentId: payment._id },
              channels: ['in_app', 'push'],
            });

            // Email reminder
            if (user.email) {
              const html = buildPaymentReminderEmail({
                name: `${user.firstName} ${user.lastName}`,
                amount: payment.amount,
                dueDate: new Date(payment.dueDate).toLocaleDateString('he-IL'),
                description: payment.description || 'דמי ועד בית',
              });
              await sendEmail({
                to: user.email,
                subject: 'תזכורת תשלום - ניהול בניינים',
                html,
              });
            }
          }

          // Find overdue payments
          const overduePayments = await Payment.find({
            status: 'pending',
            dueDate: { $lt: new Date() },
          });

          for (const payment of overduePayments) {
            await createNotification(tenantDb, {
              userId: payment.userId.toString(),
              type: 'payment_overdue',
              title: 'תשלום באיחור',
              body: `תשלום בסך ${payment.amount} ₪ עבר את תאריך היעד`,
              data: { paymentId: payment._id },
              channels: ['in_app', 'push'],
            });
          }

          logger.info(
            `Tenant ${tenant.name}: ${upcomingPayments.length} reminders, ${overduePayments.length} overdue`
          );
        } catch (err: any) {
          logger.error(`Payment reminder failed for tenant ${tenant.name}: ${err.message}`);
        }
      }
    } catch (err: any) {
      logger.error(`Payment reminder job error: ${err.message}`);
    }
  });

  logger.info('Payment reminder job scheduled (daily at 9:00 AM)');
}
