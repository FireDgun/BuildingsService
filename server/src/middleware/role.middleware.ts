import { Request, Response, NextFunction } from 'express';
import { UserRole } from '@buildings-service/shared';
import { ApiError } from '../utils/apiError.js';

export const authorize = (...roles: UserRole[]) => {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      throw ApiError.unauthorized();
    }
    if (!roles.includes(req.user.role)) {
      throw ApiError.forbidden('אין לך הרשאות לפעולה זו');
    }
    next();
  };
};
