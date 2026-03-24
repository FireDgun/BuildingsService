import { Schema } from 'mongoose';

export const PaymentSchema = new Schema({
  buildingId: { type: Schema.Types.ObjectId, ref: 'Building', required: true },
  apartmentId: { type: Schema.Types.ObjectId, ref: 'Apartment', required: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  invoiceId: { type: Schema.Types.ObjectId, ref: 'Invoice' },
  type: {
    type: String,
    enum: ['committee_fee', 'room_booking', 'special_assessment', 'other'],
    required: true,
  },
  amount: { type: Number, required: true },
  currency: { type: String, default: 'ILS' },
  status: {
    type: String,
    enum: ['pending', 'processing', 'completed', 'failed', 'refunded'],
    default: 'pending',
  },
  dueDate: { type: Date, required: true },
  paidAt: { type: Date },
  grow: {
    transactionCode: { type: String },
    processId: { type: String },
    processToken: { type: String },
    asmachta: { type: String },
    cardSuffix: { type: String },
    cardBrand: { type: String },
    paymentUrl: { type: String },
  },
  description: { type: String },
  period: { type: String },
}, {
  timestamps: true,
});

PaymentSchema.index({ buildingId: 1, status: 1 });
PaymentSchema.index({ userId: 1 });
PaymentSchema.index({ apartmentId: 1 });
PaymentSchema.index({ period: 1 });
