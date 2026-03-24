import { getTenantModel } from '../models/getModel.js';
import { logger } from '../utils/logger.js';
import type { Connection } from 'mongoose';

interface NotificationPayload {
  userId: string;
  type: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  channels?: string[];
}

export async function createNotification(
  tenantDb: Connection,
  payload: NotificationPayload
) {
  const Notification = getTenantModel(tenantDb, 'Notification');

  const notification = await Notification.create({
    userId: payload.userId,
    type: payload.type,
    title: payload.title,
    body: payload.body,
    data: payload.data || {},
    channels: payload.channels || ['in_app'],
  });

  // Try push notification if user has push tokens
  if (payload.channels?.includes('push') || payload.channels === undefined) {
    try {
      await sendPushNotification(tenantDb, payload.userId, {
        title: payload.title,
        body: payload.body,
        data: payload.data,
      });
    } catch (err: any) {
      logger.warn(`Push notification failed for user ${payload.userId}: ${err.message}`);
    }
  }

  return notification;
}

export async function sendPushNotification(
  tenantDb: Connection,
  userId: string,
  message: { title: string; body: string; data?: Record<string, unknown> }
) {
  const User = getTenantModel(tenantDb, 'User');
  const user = await User.findById(userId).select('pushTokens');

  if (!user?.pushTokens?.length) return;

  const { EXPO_ACCESS_TOKEN } = process.env;
  if (!EXPO_ACCESS_TOKEN) {
    logger.warn('EXPO_ACCESS_TOKEN not configured, skipping push');
    return;
  }

  const messages = user.pushTokens.map((token: string) => ({
    to: token,
    sound: 'default',
    title: message.title,
    body: message.body,
    data: message.data || {},
  }));

  try {
    const response = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Accept-encoding': 'gzip, deflate',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${EXPO_ACCESS_TOKEN}`,
      },
      body: JSON.stringify(messages),
    });

    if (!response.ok) {
      logger.warn(`Expo push API returned ${response.status}`);
    }
  } catch (err: any) {
    logger.error(`Expo push send error: ${err.message}`);
  }
}

export async function sendBulkNotifications(
  tenantDb: Connection,
  userIds: string[],
  payload: Omit<NotificationPayload, 'userId'>
) {
  const results = await Promise.allSettled(
    userIds.map((userId) =>
      createNotification(tenantDb, { ...payload, userId })
    )
  );

  const succeeded = results.filter((r) => r.status === 'fulfilled').length;
  const failed = results.filter((r) => r.status === 'rejected').length;
  logger.info(`Bulk notifications: ${succeeded} sent, ${failed} failed`);

  return { succeeded, failed };
}
