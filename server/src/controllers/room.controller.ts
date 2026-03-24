import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getTenantModel } from '../models/getModel.js';
import { ApiError } from '../utils/apiError.js';
import { getPagination, buildPaginatedResponse } from '../utils/paginationHelper.js';

export const getRooms = asyncHandler(async (req: Request, res: Response) => {
  const Room = getTenantModel(req.tenantDb!, 'Room');
  const { page, limit, skip } = getPagination(req);

  const filter: Record<string, unknown> = {};
  if (req.query.buildingId) filter.buildingId = req.query.buildingId;
  if (req.query.isActive !== undefined) filter.isActive = req.query.isActive === 'true';

  const [rooms, total] = await Promise.all([
    Room.find(filter)
      .populate('buildingId', 'name address')
      .skip(skip).limit(limit).sort({ name: 1 }),
    Room.countDocuments(filter),
  ]);

  res.json(buildPaginatedResponse(rooms, total, page, limit));
});

export const getRoomById = asyncHandler(async (req: Request, res: Response) => {
  const Room = getTenantModel(req.tenantDb!, 'Room');
  const room = await Room.findById(req.params.id)
    .populate('buildingId', 'name address');
  if (!room) throw ApiError.notFound('חדר לא נמצא');
  res.json({ success: true, data: room });
});

export const createRoom = asyncHandler(async (req: Request, res: Response) => {
  const Room = getTenantModel(req.tenantDb!, 'Room');
  const room = await Room.create(req.body);
  res.status(201).json({ success: true, data: room });
});

export const updateRoom = asyncHandler(async (req: Request, res: Response) => {
  const Room = getTenantModel(req.tenantDb!, 'Room');
  const room = await Room.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true });
  if (!room) throw ApiError.notFound('חדר לא נמצא');
  res.json({ success: true, data: room });
});

export const deleteRoom = asyncHandler(async (req: Request, res: Response) => {
  const Room = getTenantModel(req.tenantDb!, 'Room');
  const room = await Room.findByIdAndUpdate(
    req.params.id,
    { $set: { isActive: false } },
    { new: true },
  );
  if (!room) throw ApiError.notFound('חדר לא נמצא');
  res.json({ success: true, data: room });
});
