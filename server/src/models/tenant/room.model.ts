import { Schema } from 'mongoose';

export const RoomSchema = new Schema({
  buildingId: { type: Schema.Types.ObjectId, ref: 'Building', required: true },
  name: { type: String, required: true, trim: true },
  description: { type: String },
  capacity: { type: Number },
  floor: { type: Number },
  amenities: [{ type: String }],
  bookingFee: { type: Number, default: 0 },
  maxBookingHours: { type: Number, default: 4 },
  availableHours: {
    start: { type: String, default: '08:00' },
    end: { type: String, default: '22:00' },
  },
  availableDays: [{ type: Number }],
  requiresApproval: { type: Boolean, default: false },
  images: [{ type: String }],
  isActive: { type: Boolean, default: true },
}, {
  timestamps: true,
});

RoomSchema.index({ buildingId: 1 });
