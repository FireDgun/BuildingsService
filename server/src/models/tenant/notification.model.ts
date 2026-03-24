import { Schema } from 'mongoose';

export const NotificationSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  type: {
    type: String,
    enum: ['service_request', 'payment', 'committee_message', 'voting', 'approval', 'attendance', 'room_booking', 'general'],
    required: true,
  },
  title: { type: String, required: true },
  body: { type: String, required: true },
  data: { type: Schema.Types.Mixed },
  channels: [{ type: String, enum: ['push', 'sms', 'email', 'in_app'] }],
  channelResults: [{
    channel: { type: String },
    sentAt: { type: Date },
    deliveredAt: { type: Date },
    status: { type: String, enum: ['pending', 'sent', 'delivered', 'failed'] },
    error: { type: String },
  }],
  isRead: { type: Boolean, default: false },
  readAt: { type: Date },
}, {
  timestamps: { createdAt: true, updatedAt: false },
});

NotificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 });
