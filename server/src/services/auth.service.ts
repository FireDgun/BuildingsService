import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { Connection } from 'mongoose';
import { config } from '../config/index.js';
import { getTenantModel } from '../models/getModel.js';
import { getMasterDb } from '../config/db.js';
import { TenantSchema } from '../models/master/tenant.model.js';
import { ApiError } from '../utils/apiError.js';
import type { TokenPayload, AuthResponse } from '@buildings-service/shared';

const SALT_ROUNDS = 12;

export const hashPassword = async (password: string): Promise<string> => {
  return bcrypt.hash(password, SALT_ROUNDS);
};

export const comparePassword = async (password: string, hash: string): Promise<boolean> => {
  return bcrypt.compare(password, hash);
};

export const generateAccessToken = (payload: TokenPayload): string => {
  return jwt.sign(payload, config.jwtAccessSecret, {
    expiresIn: config.jwtAccessExpiry,
  } as jwt.SignOptions);
};

export const generateRefreshToken = (payload: TokenPayload): string => {
  return jwt.sign(payload, config.jwtRefreshSecret, {
    expiresIn: config.jwtRefreshExpiry,
  } as jwt.SignOptions);
};

export const verifyRefreshToken = (token: string): TokenPayload => {
  return jwt.verify(token, config.jwtRefreshSecret) as TokenPayload;
};

export const register = async (
  tenantDb: Connection,
  tenantId: string,
  data: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    phone?: string;
    role?: string;
    buildingId?: string;
    apartmentId?: string;
  },
): Promise<AuthResponse> => {
  const User = getTenantModel(tenantDb, 'User');

  const existing = await User.findOne({ email: data.email.toLowerCase() });
  if (existing) {
    throw ApiError.conflict('אימייל זה כבר רשום במערכת');
  }

  const passwordHash = await hashPassword(data.password);
  const user = await User.create({
    email: data.email.toLowerCase(),
    passwordHash,
    firstName: data.firstName,
    lastName: data.lastName,
    phone: data.phone,
    role: data.role || 'resident',
    buildingId: data.buildingId,
    apartmentId: data.apartmentId,
  });

  const tokenPayload: TokenPayload = {
    userId: user._id.toString(),
    tenantId,
    role: user.role,
    email: user.email,
    buildingId: user.buildingId?.toString(),
  };

  const accessToken = generateAccessToken(tokenPayload);
  const refreshToken = generateRefreshToken(tokenPayload);

  user.refreshToken = refreshToken;
  user.lastLogin = new Date();
  await user.save();

  return {
    accessToken,
    refreshToken,
    user: {
      _id: user._id.toString(),
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      buildingId: user.buildingId?.toString(),
      apartmentId: user.apartmentId?.toString(),
      avatar: user.avatar,
    },
  };
};

export const login = async (
  tenantDb: Connection,
  tenantId: string,
  email: string,
  password: string,
): Promise<AuthResponse> => {
  const User = getTenantModel(tenantDb, 'User');

  const user = await User.findOne({ email: email.toLowerCase(), isActive: true });
  if (!user) {
    throw ApiError.unauthorized('אימייל או סיסמה שגויים');
  }

  const isValid = await comparePassword(password, user.passwordHash);
  if (!isValid) {
    throw ApiError.unauthorized('אימייל או סיסמה שגויים');
  }

  const tokenPayload: TokenPayload = {
    userId: user._id.toString(),
    tenantId,
    role: user.role,
    email: user.email,
    buildingId: user.buildingId?.toString(),
  };

  const accessToken = generateAccessToken(tokenPayload);
  const refreshToken = generateRefreshToken(tokenPayload);

  user.refreshToken = refreshToken;
  user.lastLogin = new Date();
  await user.save();

  return {
    accessToken,
    refreshToken,
    user: {
      _id: user._id.toString(),
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      buildingId: user.buildingId?.toString(),
      apartmentId: user.apartmentId?.toString(),
      avatar: user.avatar,
    },
  };
};

export const refreshTokens = async (
  refreshTokenStr: string,
): Promise<{ accessToken: string; refreshToken: string }> => {
  const decoded = verifyRefreshToken(refreshTokenStr);

  const masterDb = getMasterDb();
  const TenantModel = masterDb.models.Tenant || masterDb.model('Tenant', TenantSchema);
  const tenant = await TenantModel.findById(decoded.tenantId);
  if (!tenant || !tenant.isActive) {
    throw ApiError.unauthorized('חברה לא פעילה');
  }

  const tenantDb = masterDb.useDb(tenant.dbName, { useCache: true });
  const User = getTenantModel(tenantDb, 'User');
  const user = await User.findById(decoded.userId);

  if (!user || !user.isActive || user.refreshToken !== refreshTokenStr) {
    throw ApiError.unauthorized('טוקן רענון לא תקין');
  }

  const tokenPayload: TokenPayload = {
    userId: user._id.toString(),
    tenantId: decoded.tenantId,
    role: user.role,
    email: user.email,
    buildingId: user.buildingId?.toString(),
  };

  const accessToken = generateAccessToken(tokenPayload);
  const newRefreshToken = generateRefreshToken(tokenPayload);

  user.refreshToken = newRefreshToken;
  await user.save();

  return { accessToken, refreshToken: newRefreshToken };
};

export const logout = async (
  tenantDb: Connection,
  userId: string,
): Promise<void> => {
  const User = getTenantModel(tenantDb, 'User');
  await User.findByIdAndUpdate(userId, { refreshToken: null });
};
