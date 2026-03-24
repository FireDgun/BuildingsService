import { Schema } from 'mongoose';

export const RoomBookingSchema = new Schema({
  roomId: { type: Schema.Types.ObjectId, ref: 'Room', required: true },
  buildingId: { type: Schema.Types.ObjectId, ref: 'Building', required: true },
  bookedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true, trim: true },
  date: { type: Date, required: true },
  startTime: { type: String, required: true },
  endTime: { type: String, required: true },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'cancelled'],
    default: 'pending',
  },
  paymentId: { type: Schema.Types.ObjectId, ref: 'Payment' },
  notes: { type: String },
  approvedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  approvedAt: { type: Date },
}, {
  timestamps: true,
});

RoomBookingSchema.index({ roomId: 1, date: 1 });
RoomBookingSchema.index({ bookedBy: 1 });
