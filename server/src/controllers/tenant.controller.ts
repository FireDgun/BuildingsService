import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as tenantService from '../services/tenant.service.js';

export const createTenant = asyncHandler(async (req: Request, res: Response) => {
  const tenant = await tenantService.createTenant(req.body);
  res.status(201).json({ success: true, data: tenant });
});

export const getTenants = asyncHandler(async (_req: Request, res: Response) => {
  const tenants = await tenantService.getTenants();
  res.json({ success: true, data: tenants });
});

export const getTenantById = asyncHandler(async (req: Request, res: Response) => {
  const tenant = await tenantService.getTenantById(req.params.id);
  res.json({ success: true, data: tenant });
});

export const updateTenant = asyncHandler(async (req: Request, res: Response) => {
  const tenant = await tenantService.updateTenant(req.params.id, req.body);
  res.json({ success: true, data: tenant });
});
