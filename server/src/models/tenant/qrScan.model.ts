import { Schema } from 'mongoose';

export const QRScanSchema = new Schema({
  qrCodeId: { type: Schema.Types.ObjectId, ref: 'QRCode', required: true },
  scannedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  buildingId: { type: Schema.Types.ObjectId, ref: 'Building', required: true },
  scannedAt: { type: Date, default: Date.now, required: true },
  location: {
    latitude: { type: Number },
    longitude: { type: Number },
  },
  notes: { type: String },
  scanType: { type: String, enum: ['check_in', 'check_out', 'inspection'], default: 'check_in' },
});

QRScanSchema.index({ scannedBy: 1, scannedAt: -1 });
QRScanSchema.index({ buildingId: 1, scannedAt: -1 });
