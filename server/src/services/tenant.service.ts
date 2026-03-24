import { getMasterDb, getTenantDb } from '../config/db.js';
import { TenantSchema } from '../models/master/tenant.model.js';
import { getTenantModel } from '../models/getModel.js';
import { hashPassword } from './auth.service.js';
import { ApiError } from '../utils/apiError.js';

export const createTenant = async (data: {
  name: string;
  slug: string;
  contactEmail: string;
  contactPhone?: string;
  address?: string;
  adminEmail: string;
  adminPassword: string;
  adminFirstName: string;
  adminLastName: string;
}) => {
  const masterDb = getMasterDb();
  const TenantModel = masterDb.models.Tenant || masterDb.model('Tenant', TenantSchema);

  const existing = await TenantModel.findOne({ slug: data.slug });
  if (existing) {
    throw ApiError.conflict('שם חברה זה כבר קיים במערכת');
  }

  const dbName = `tenant_${data.slug}`;

  const tenant = await TenantModel.create({
    name: data.name,
    slug: data.slug,
    dbName,
    contactEmail: data.contactEmail,
    contactPhone: data.contactPhone,
    address: data.address,
    growSettings: { sandboxMode: true },
    settings: {
      defaultLanguage: 'he',
      currency: 'ILS',
      timezone: 'Asia/Jerusalem',
    },
  });

  // Create admin user in tenant DB
  const tenantDb = getTenantDb(dbName);
  const User = getTenantModel(tenantDb, 'User');
  const passwordHash = await hashPassword(data.adminPassword);

  await User.create({
    email: data.adminEmail.toLowerCase(),
    passwordHash,
    role: 'management_company',
    firstName: data.adminFirstName,
    lastName: data.adminLastName,
  });

  return tenant;
};

export const getTenants = async () => {
  const masterDb = getMasterDb();
  const TenantModel = masterDb.models.Tenant || masterDb.model('Tenant', TenantSchema);
  return TenantModel.find().sort({ createdAt: -1 });
};

export const getTenantById = async (id: string) => {
  const masterDb = getMasterDb();
  const TenantModel = masterDb.models.Tenant || masterDb.model('Tenant', TenantSchema);
  const tenant = await TenantModel.findById(id);
  if (!tenant) throw ApiError.notFound('חברה לא נמצאה');
  return tenant;
};

export const updateTenant = async (id: string, data: Record<string, unknown>) => {
  const masterDb = getMasterDb();
  const TenantModel = masterDb.models.Tenant || masterDb.model('Tenant', TenantSchema);
  const tenant = await TenantModel.findByIdAndUpdate(id, { $set: data }, { new: true });
  if (!tenant) throw ApiError.notFound('חברה לא נמצאה');
  return tenant;
};
