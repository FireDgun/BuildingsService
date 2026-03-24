import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config/index.js';
import { ApiError } from '../utils/apiError.js';
import type { TokenPayload } from '@buildings-service/shared';

export const authMiddleware = (req: Request, _res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw ApiError.unauthorized('טוקן לא סופק');
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, config.jwtAccessSecret) as TokenPayload;
    req.user = {
      userId: decoded.userId,
      tenantId: decoded.tenantId,
      role: decoded.role,
      email: decoded.email,
      buildingId: decoded.buildingId,
    };
    next();
  } catch {
    throw ApiError.unauthorized('טוקן לא תקין או שפג תוקפו');
  }
};
