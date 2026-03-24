import { Schema } from 'mongoose';

export const BuildingSchema = new Schema({
  name: { type: String, required: true, trim: true },
  address: {
    street: { type: String, required: true },
    city: { type: String, required: true },
    zipCode: { type: String },
  },
  floors: { type: Number, required: true },
  totalApartments: { type: Number, required: true },
  committeeMembers: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  monthlyFee: { type: Number, default: 0 },
  commonAreas: [{ type: String }],
  managedSince: { type: Date },
  isActive: { type: Boolean, default: true },
}, {
  timestamps: true,
});
