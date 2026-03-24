import { Schema } from 'mongoose';

export const BuildingApprovalSchema = new Schema({
  buildingId: { type: Schema.Types.ObjectId, ref: 'Building', required: true },
  type: { type: String, required: true },
  title: { type: String, required: true },
  description: { type: String },
  frequency: {
    type: String,
    enum: ['monthly', 'quarterly', 'semi_annual', 'annual', 'one_time'],
    required: true,
  },
  nextDueDate: { type: Date, required: true },
  lastCompletedDate: { type: Date },
  status: {
    type: String,
    enum: ['pending', 'in_progress', 'approved', 'overdue', 'expired'],
    default: 'pending',
  },
  assignedTo: { type: Schema.Types.ObjectId, ref: 'User' },
  documents: [{ type: String }],
  history: [{
    completedAt: { type: Date },
    completedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    status: { type: String },
    documentUrl: { type: String },
    notes: { type: String },
  }],
  reminderDaysBefore: { type: Number, default: 30 },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
}, {
  timestamps: true,
});

BuildingApprovalSchema.index({ buildingId: 1, nextDueDate: 1 });
