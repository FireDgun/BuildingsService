import { Schema } from 'mongoose';

export const CommitteeMessageSchema = new Schema({
  buildingId: { type: Schema.Types.ObjectId, ref: 'Building', required: true },
  authorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true, trim: true },
  body: { type: String, required: true },
  category: {
    type: String,
    enum: ['announcement', 'maintenance', 'financial', 'general', 'urgent'],
    default: 'general',
  },
  attachments: [{ type: String }],
  isPinned: { type: Boolean, default: false },
  readBy: [{ type: Schema.Types.ObjectId, ref: 'User' }],
}, {
  timestamps: true,
});

CommitteeMessageSchema.index({ buildingId: 1, createdAt: -1 });
CommitteeMessageSchema.index({ buildingId: 1, isPinned: -1 });
