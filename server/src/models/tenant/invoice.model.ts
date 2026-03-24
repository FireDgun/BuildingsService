import { Schema } from 'mongoose';

export const InvoiceSchema = new Schema({
  buildingId: { type: Schema.Types.ObjectId, ref: 'Building', required: true },
  invoiceNumber: { type: String, required: true, unique: true },
  period: { type: String, required: true },
  generatedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  items: [{
    apartmentId: { type: Schema.Types.ObjectId, ref: 'Apartment' },
    userId: { type: Schema.Types.ObjectId, ref: 'User' },
    description: { type: String },
    amount: { type: Number },
  }],
  totalAmount: { type: Number, required: true },
  paidAmount: { type: Number, default: 0 },
  status: {
    type: String,
    enum: ['draft', 'sent', 'partially_paid', 'paid', 'overdue', 'cancelled'],
    default: 'draft',
  },
  dueDate: { type: Date, required: true },
  sentAt: { type: Date },
}, {
  timestamps: true,
});

InvoiceSchema.index({ buildingId: 1, period: 1 });
