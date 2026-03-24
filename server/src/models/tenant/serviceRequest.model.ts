import { Schema } from 'mongoose';

export const ServiceRequestSchema = new Schema({
  buildingId: { type: Schema.Types.ObjectId, ref: 'Building', required: true },
  apartmentId: { type: Schema.Types.ObjectId, ref: 'Apartment' },
  requestedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  assignedTo: { type: Schema.Types.ObjectId, ref: 'User' },
  category: {
    type: String,
    enum: ['plumbing', 'electrical', 'elevator', 'cleaning', 'structural', 'pest_control', 'gardening', 'security', 'other'],
    required: true,
  },
  title: { type: String, required: true, trim: true },
  description: { type: String, required: true },
  location: { type: String },
  priority: { type: String, enum: ['low', 'medium', 'high', 'urgent'], default: 'medium' },
  status: { type: String, enum: ['new', 'in_progress', 'completed', 'rejected', 'on_hold'], default: 'new' },
  images: [{ type: String }],
  statusHistory: [{
    status: { type: String },
    changedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    changedAt: { type: Date, default: Date.now },
    note: { type: String },
  }],
  resolution: { type: String },
  completedAt: { type: Date },
  estimatedCost: { type: Number },
  actualCost: { type: Number },
}, {
  timestamps: true,
});

ServiceRequestSchema.index({ buildingId: 1, status: 1 });
ServiceRequestSchema.index({ requestedBy: 1 });
ServiceRequestSchema.index({ assignedTo: 1 });
