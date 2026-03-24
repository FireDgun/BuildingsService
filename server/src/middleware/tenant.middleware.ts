import { Request, Response, NextFunction } from 'express';
import { getTenantDb, getMasterDb } from '../config/db.js';
import { ApiError } from '../utils/apiError.js';
import { TenantSchema } from '../models/master/tenant.model.js';

export const tenantMiddleware = async (req: Request, _res: Response, next: NextFunction) => {
  if (!req.user?.tenantId) {
    throw ApiError.unauthorized('חסר מזהה חברה');
  }

  const masterDb = getMasterDb();
  const TenantModel = masterDb.models.Tenant || masterDb.model('Tenant', TenantSchema);

  const tenant = await TenantModel.findById(req.user.tenantId);
  if (!tenant) {
    throw ApiError.notFound('חברה לא נמצאה');
  }
  if (!tenant.isActive) {
    throw ApiError.forbidden('חשבון החברה אינו פעיל');
  }

  req.tenantDb = getTenantDb(tenant.dbName);
  next();
};
