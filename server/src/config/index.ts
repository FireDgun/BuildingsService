import dotenv from 'dotenv';
dotenv.config();

export const config = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '5000', 10),

  // MongoDB
  mongoUri: process.env.MONGO_URI || 'mongodb://localhost:27017',
  masterDbName: process.env.MASTER_DB_NAME || 'buildings_master',

  // JWT
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET || 'default-access-secret',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || 'default-refresh-secret',
  jwtAccessExpiry: process.env.JWT_ACCESS_EXPIRY || '15m',
  jwtRefreshExpiry: process.env.JWT_REFRESH_EXPIRY || '7d',

  // Grow / Meshulam
  grow: {
    sandboxMode: process.env.GROW_SANDBOX_MODE === 'true',
    sandboxUrl: process.env.GROW_SANDBOX_URL || 'https://sandbox.meshulam.co.il/api/light/server/1.0',
    productionUrl: process.env.GROW_PRODUCTION_URL || 'https://grow.meshulam.co.il/api/light/server/1.0',
    defaultUserId: process.env.GROW_DEFAULT_USER_ID || '',
    defaultPageCode: process.env.GROW_DEFAULT_PAGE_CODE || '',
    defaultApiKey: process.env.GROW_DEFAULT_API_KEY || '',
    sdkWalletApiKey: process.env.GROW_SDK_WALLET_API_KEY || '',
  },

  // Payment URLs
  paymentSuccessUrl: process.env.PAYMENT_SUCCESS_URL || 'http://localhost:5173/payments/success',
  paymentErrorUrl: process.env.PAYMENT_ERROR_URL || 'http://localhost:5173/payments/error',
  paymentWebhookUrl: process.env.PAYMENT_WEBHOOK_URL || 'http://localhost:5000/api/payments/webhook',

  // Notifications
  expoAccessToken: process.env.EXPO_ACCESS_TOKEN || '',
  sendgridApiKey: process.env.SENDGRID_API_KEY || '',
  emailFrom: process.env.EMAIL_FROM || 'noreply@buildingsservice.co.il',
  emailFromName: process.env.EMAIL_FROM_NAME || 'Buildings Service',

  // Cloudinary
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
  },

  // CORS
  corsOrigins: (process.env.CORS_ORIGINS || 'http://localhost:5173').split(','),

  // Encryption
  encryptionKey: process.env.ENCRYPTION_KEY || 'default-encryption-key',
};
