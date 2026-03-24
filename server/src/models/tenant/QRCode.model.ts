import { Schema } from 'mongoose';

export const QRCodeSchema = new Schema({
  buildingId: { type: Schema.Types.ObjectId, ref: 'Building', required: true },
  location: { type: String, required: true },
  description: { type: String },
  code: { type: String, required: true, unique: true },
  qrImageUrl: { type: String },
  isActive: { type: Boolean, default: true },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
}, {
  timestamps: true,
});

QRCodeSchema.index({ buildingId: 1 });
