import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getTenantModel } from '../models/getModel.js';
import { ApiError } from '../utils/apiError.js';
import { getPagination, buildPaginatedResponse } from '../utils/paginationHelper.js';

export const getApartments = asyncHandler(async (req: Request, res: Response) => {
  const Apartment = getTenantModel(req.tenantDb!, 'Apartment');
  const { page, limit, skip } = getPagination(req);
  const { buildingId } = req.params;

  const [apartments, total] = await Promise.all([
    Apartment.find({ buildingId }).populate('residents', 'firstName lastName email phone').skip(skip).limit(limit).sort({ floor: 1, number: 1 }),
    Apartment.countDocuments({ buildingId }),
  ]);

  res.json(buildPaginatedResponse(apartments, total, page, limit));
});

export const getApartmentById = asyncHandler(async (req: Request, res: Response) => {
  const Apartment = getTenantModel(req.tenantDb!, 'Apartment');
  const apartment = await Apartment.findById(req.params.id).populate('residents', 'firstName lastName email phone');
  if (!apartment) throw ApiError.notFound('דירה לא נמצאה');
  res.json({ success: true, data: apartment });
});

export const createApartment = asyncHandler(async (req: Request, res: Response) => {
  const Apartment = getTenantModel(req.tenantDb!, 'Apartment');
  const apartment = await Apartment.create({ ...req.body, buildingId: req.params.buildingId });
  res.status(201).json({ success: true, data: apartment });
});

export const updateApartment = asyncHandler(async (req: Request, res: Response) => {
  const Apartment = getTenantModel(req.tenantDb!, 'Apartment');
  const apartment = await Apartment.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true });
  if (!apartment) throw ApiError.notFound('דירה לא נמצאה');
  res.json({ success: true, data: apartment });
});
