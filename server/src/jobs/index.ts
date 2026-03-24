import { startPaymentReminderJob } from './paymentReminder.job.js';
import { startAttendanceCheckerJob } from './attendanceChecker.job.js';
import { startApprovalReminderJob } from './approvalReminder.job.js';
import { logger } from '../utils/logger.js';

export function startAllJobs() {
  logger.info('Starting scheduled jobs...');
  startPaymentReminderJob();
  startAttendanceCheckerJob();
  startApprovalReminderJob();
  logger.info('All scheduled jobs started');
}
