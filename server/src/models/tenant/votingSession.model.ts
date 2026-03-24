import { Schema } from 'mongoose';

export const VotingSessionSchema = new Schema({
  buildingId: { type: Schema.Types.ObjectId, ref: 'Building', required: true },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true, trim: true },
  description: { type: String },
  options: [{
    label: { type: String, required: true },
    description: { type: String },
  }],
  status: { type: String, enum: ['draft', 'active', 'closed'], default: 'draft' },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  eligibleVoters: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  voterCount: { type: Number, default: 0 },
}, {
  timestamps: true,
});

VotingSessionSchema.index({ buildingId: 1, status: 1 });
