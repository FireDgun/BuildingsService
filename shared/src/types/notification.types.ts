import { NotificationType, NotificationChannel } from '../enums/statuses.enum.js';

export interface IChannelResult {
  channel: NotificationChannel;
  sentAt?: Date;
  deliveredAt?: Date;
  status: 'pending' | 'sent' | 'delivered' | 'failed';
  error?: string;
}

export interface INotification {
  _id: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  channels: NotificationChannel[];
  channelResults: IChannelResult[];
  isRead: boolean;
  readAt?: Date;
  createdAt: Date;
}
