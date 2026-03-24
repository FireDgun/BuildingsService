import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as authService from '../services/auth.service.js';
import { getMasterDb, getTenantDb } from '../config/db.js';
import { TenantSchema } from '../models/master/tenant.model.js';
import { ApiError } from '../utils/apiError.js';

export const register = asyncHandler(async (req: Request, res: Response) => {
  const { email, password, firstName, lastName, phone, role, buildingId, apartmentId, companyCode } = req.body;

  if (!companyCode) {
    throw ApiError.badRequest('קוד חברה נדרש');
  }

  const masterDb = getMasterDb();
  const TenantModel = masterDb.models.Tenant || masterDb.model('Tenant', TenantSchema);

  // Find tenant by slug (companyCode) instead of ObjectId
  const tenant = await TenantModel.findOne({ slug: companyCode.toLowerCase().trim() });
  if (!tenant || !tenant.isActive) {
    throw ApiError.notFound('חברה לא נמצאה. אנא בדוק את קוד החברה');
  }

  const tenantDb = getTenantDb(tenant.dbName);
  const result = await authService.register(tenantDb, tenant._id.toString(), {
    email, password, firstName, lastName, phone, role, buildingId, apartmentId,
  });

  res.status(201).json({ success: true, data: result });
});

export const registerCompany = asyncHandler(async (req: Request, res: Response) => {
  const { companyName, companySlug, contactEmail, contactPhone, address, adminFirstName, adminLastName, adminPassword } = req.body;

  if (!companyName || !companySlug || !contactEmail || !adminFirstName || !adminLastName || !adminPassword) {
    throw ApiError.badRequest('כל השדות הנדרשים חייבים להיות מלאים');
  }

  const slug = companySlug.toLowerCase().trim().replace(/[^a-z0-9-]/g, '-');
  const dbName = `buildings_${slug.replace(/-/g, '_')}`;

  const masterDb = getMasterDb();
  const TenantModel = masterDb.models.Tenant || masterDb.model('Tenant', TenantSchema);

  // Check if slug is taken
  const existing = await TenantModel.findOne({ slug });
  if (existing) {
    throw ApiError.conflict('קוד חברה זה כבר תפוס');
  }

  // Create tenant in master DB
  const tenant = await TenantModel.create({
    name: companyName,
    slug,
    dbName,
    contactEmail,
    contactPhone,
    address,
    isActive: true,
  });

  // Create admin user in tenant DB
  const tenantDb = getTenantDb(dbName);
  const result = await authService.register(tenantDb, tenant._id.toString(), {
    email: contactEmail,
    password: adminPassword,
    firstName: adminFirstName,
    lastName: adminLastName,
    phone: contactPhone,
    role: 'management_company',
  });

  res.status(201).json({
    success: true,
    data: {
      ...result,
      tenant: {
        _id: tenant._id,
        name: tenant.name,
        slug: tenant.slug,
      },
    },
  });
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = req.body;

  const masterDb = getMasterDb();
  const TenantModel = masterDb.models.Tenant || masterDb.model('Tenant', TenantSchema);
  const tenants = await TenantModel.find({ isActive: true });

  for (const tenant of tenants) {
    try {
      const tenantDb = getTenantDb(tenant.dbName);
      const result = await authService.login(tenantDb, tenant._id.toString(), email, password);
      res.json({ success: true, data: result });
      return;
    } catch {
      continue;
    }
  }

  throw ApiError.unauthorized('אימייל או סיסמה שגויים');
});

export const refreshToken = asyncHandler(async (req: Request, res: Response) => {
  const { refreshToken: token } = req.body;

  if (!token) {
    throw ApiError.badRequest('טוקן רענון נדרש');
  }

  const result = await authService.refreshTokens(token);
  res.json({ success: true, data: result });
});

export const logout = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user || !req.tenantDb) {
    throw ApiError.unauthorized();
  }

  await authService.logout(req.tenantDb, req.user.userId);
  res.json({ success: true, message: 'התנתקת בהצלחה' });
});
