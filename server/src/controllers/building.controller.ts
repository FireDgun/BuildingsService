import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getTenantModel } from '../models/getModel.js';
import { ApiError } from '../utils/apiError.js';
import { getPagination, buildPaginatedResponse } from '../utils/paginationHelper.js';

export const getBuildings = asyncHandler(async (req: Request, res: Response) => {
  const Building = getTenantModel(req.tenantDb!, 'Building');
  const { page, limit, skip } = getPagination(req);

  const filter: Record<string, unknown> = { isActive: true };
  if (req.query.city) filter['address.city'] = req.query.city;

  const [buildings, total] = await Promise.all([
    Building.find(filter).skip(skip).limit(limit).sort({ createdAt: -1 }),
    Building.countDocuments(filter),
  ]);

  res.json(buildPaginatedResponse(buildings, total, page, limit));
});

export const getBuildingById = asyncHandler(async (req: Request, res: Response) => {
  const Building = getTenantModel(req.tenantDb!, 'Building');
  const building = await Building.findById(req.params.id);
  if (!building) throw ApiError.notFound('בניין לא נמצא');
  res.json({ success: true, data: building });
});

export const createBuilding = asyncHandler(async (req: Request, res: Response) => {
  const Building = getTenantModel(req.tenantDb!, 'Building');
  const building = await Building.create(req.body);
  res.status(201).json({ success: true, data: building });
});

export const updateBuilding = asyncHandler(async (req: Request, res: Response) => {
  const Building = getTenantModel(req.tenantDb!, 'Building');
  const building = await Building.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true });
  if (!building) throw ApiError.notFound('בניין לא נמצא');
  res.json({ success: true, data: building });
});

export const getBuildingStats = asyncHandler(async (req: Request, res: Response) => {
  const buildingId = req.params.id;
  const Apartment = getTenantModel(req.tenantDb!, 'Apartment');
  const ServiceRequest = getTenantModel(req.tenantDb!, 'ServiceRequest');
  const Payment = getTenantModel(req.tenantDb!, 'Payment');
  const User = getTenantModel(req.tenantDb!, 'User');

  const [totalApartments, totalResidents, openRequests, pendingPayments] = await Promise.all([
    Apartment.countDocuments({ buildingId }),
    User.countDocuments({ buildingId, role: 'resident', isActive: true }),
    ServiceRequest.countDocuments({ buildingId, status: { $in: ['new', 'in_progress'] } }),
    Payment.countDocuments({ buildingId, status: 'pending' }),
  ]);

  res.json({
    success: true,
    data: { totalApartments, totalResidents, openRequests, pendingPayments },
  });
});
