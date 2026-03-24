import mongoose from 'mongoose';
import { config } from './index.js';
import { logger } from '../utils/logger.js';

export const connectDB = async (): Promise<typeof mongoose> => {
  try {
    const conn = await mongoose.connect(config.mongoUri, {
      dbName: config.masterDbName,
    });
    logger.info(`MongoDB connected: ${conn.connection.host}/${config.masterDbName}`);
    return conn;
  } catch (error) {
    logger.error('MongoDB connection error:', error);
    process.exit(1);
  }
};

export const getMasterDb = () => {
  return mongoose.connection;
};

export const getTenantDb = (dbName: string) => {
  return mongoose.connection.useDb(dbName, { useCache: true });
};
