import { Schema } from 'mongoose';

export const ApartmentSchema = new Schema({
  buildingId: { type: Schema.Types.ObjectId, ref: 'Building', required: true },
  number: { type: String, required: true, trim: true },
  floor: { type: Number, required: true },
  residents: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  ownerName: { type: String },
  ownerPhone: { type: String },
  ownerEmail: { type: String },
  size: { type: Number },
  rooms: { type: Number },
  hasParking: { type: Boolean, default: false },
  hasStorage: { type: Boolean, default: false },
  isOccupied: { type: Boolean, default: true },
  notes: { type: String },
}, {
  timestamps: true,
});

ApartmentSchema.index({ buildingId: 1, number: 1 }, { unique: true });
