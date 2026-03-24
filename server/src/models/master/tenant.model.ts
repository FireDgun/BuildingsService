import { Schema } from 'mongoose';

export const TenantSchema = new Schema({
  name: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  dbName: { type: String, required: true, unique: true },
  contactEmail: { type: String, required: true },
  contactPhone: { type: String },
  address: { type: String },
  logo: { type: String },
  plan: { type: String, enum: ['free', 'basic', 'pro', 'enterprise'], default: 'basic' },
  isActive: { type: Boolean, default: true },
  growSettings: {
    userId: { type: String },
    pageCode: { type: String },
    standingOrderPageCode: { type: String },
    apiKey: { type: String },
    sdkWalletApiKey: { type: String },
    webhookSecret: { type: String },
    sandboxMode: { type: Boolean, default: true },
  },
  settings: {
    defaultLanguage: { type: String, default: 'he' },
    currency: { type: String, default: 'ILS' },
    timezone: { type: String, default: 'Asia/Jerusalem' },
    smsEnabled: { type: Boolean, default: false },
    emailEnabled: { type: Boolean, default: false },
    pushEnabled: { type: Boolean, default: false },
  },
  maxBuildings: { type: Number, default: 10 },
  maxUsersPerBuilding: { type: Number, default: 200 },
}, {
  timestamps: true,
});
