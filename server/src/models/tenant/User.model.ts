import { Schema } from 'mongoose';

export const UserSchema = new Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  role: {
    type: String,
    enum: ['resident', 'committee', 'maintenance_worker', 'management_company', 'super_admin'],
    required: true,
  },
  firstName: { type: String, required: true, trim: true },
  lastName: { type: String, required: true, trim: true },
  phone: { type: String, trim: true },
  avatar: { type: String },
  buildingId: { type: Schema.Types.ObjectId, ref: 'Building' },
  apartmentId: { type: Schema.Types.ObjectId, ref: 'Apartment' },
  workerDetails: {
    specialization: { type: String },
    assignedBuildings: [{ type: Schema.Types.ObjectId, ref: 'Building' }],
    workSchedule: [{
      dayOfWeek: { type: Number },
      startTime: { type: String },
      endTime: { type: String },
    }],
  },
  pushTokens: [{ type: String }],
  refreshToken: { type: String },
  isActive: { type: Boolean, default: true },
  lastLogin: { type: Date },
}, {
  timestamps: true,
});

UserSchema.index({ buildingId: 1 });
UserSchema.index({ role: 1 });
