import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getTenantModel } from '../models/getModel.js';
import { ApiError } from '../utils/apiError.js';
import { getPagination, buildPaginatedResponse } from '../utils/paginationHelper.js';
import { UserRole } from '@buildings-service/shared';

export const getServiceRequests = asyncHandler(async (req: Request, res: Response) => {
  const SR = getTenantModel(req.tenantDb!, 'ServiceRequest');
  const { page, limit, skip } = getPagination(req);

  const filter: Record<string, unknown> = {};
  if (req.query.buildingId) filter.buildingId = req.query.buildingId;
  if (req.query.status) filter.status = req.query.status;
  if (req.query.category) filter.category = req.query.category;
  if (req.query.priority) filter.priority = req.query.priority;

  // Residents see only their own requests
  if (req.user!.role === UserRole.RESIDENT) {
    filter.requestedBy = req.user!.userId;
  } else if (req.user!.role === UserRole.MAINTENANCE_WORKER) {
    filter.assignedTo = req.user!.userId;
  }

  const [requests, total] = await Promise.all([
    SR.find(filter)
      .populate('requestedBy', 'firstName lastName')
      .populate('assignedTo', 'firstName lastName')
      .skip(skip).limit(limit).sort({ createdAt: -1 }),
    SR.countDocuments(filter),
  ]);

  res.json(buildPaginatedResponse(requests, total, page, limit));
});

export const getServiceRequestById = asyncHandler(async (req: Request, res: Response) => {
  const SR = getTenantModel(req.tenantDb!, 'ServiceRequest');
  const sr = await SR.findById(req.params.id)
    .populate('requestedBy', 'firstName lastName email phone')
    .populate('assignedTo', 'firstName lastName email phone')
    .populate('statusHistory.changedBy', 'firstName lastName');
  if (!sr) throw ApiError.notFound('בקשת שירות לא נמצאה');
  res.json({ success: true, data: sr });
});

export const createServiceRequest = asyncHandler(async (req: Request, res: Response) => {
  const SR = getTenantModel(req.tenantDb!, 'ServiceRequest');
  const sr = await SR.create({
    ...req.body,
    requestedBy: req.user!.userId,
    statusHistory: [{ status: 'new', changedBy: req.user!.userId, changedAt: new Date() }],
  });

  // Create notification for management
  const Notification = getTenantModel(req.tenantDb!, 'Notification');
  const User = getTenantModel(req.tenantDb!, 'User');
  const managers = await User.find({
    buildingId: req.body.buildingId,
    role: { $in: ['management_company', 'committee'] },
    isActive: true,
  });

  for (const manager of managers) {
    await Notification.create({
      userId: manager._id,
      type: 'service_request',
      title: 'בקשת שירות חדשה',
      body: `בקשה חדשה: ${req.body.title}`,
      data: { serviceRequestId: sr._id },
      channels: ['in_app'],
    });
  }

  res.status(201).json({ success: true, data: sr });
});

export const updateServiceRequest = asyncHandler(async (req: Request, res: Response) => {
  const SR = getTenantModel(req.tenantDb!, 'ServiceRequest');
  const sr = await SR.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true });
  if (!sr) throw ApiError.notFound('בקשת שירות לא נמצאה');
  res.json({ success: true, data: sr });
});

export const updateServiceRequestStatus = asyncHandler(async (req: Request, res: Response) => {
  const SR = getTenantModel(req.tenantDb!, 'ServiceRequest');
  const { status, note } = req.body;

  const sr = await SR.findById(req.params.id);
  if (!sr) throw ApiError.notFound('בקשת שירות לא נמצאה');

  sr.status = status;
  sr.statusHistory.push({ status, changedBy: req.user!.userId, changedAt: new Date(), note });
  if (status === 'completed') sr.completedAt = new Date();
  await sr.save();

  // Notify the requester
  const Notification = getTenantModel(req.tenantDb!, 'Notification');
  await Notification.create({
    userId: sr.requestedBy,
    type: 'service_request',
    title: 'עדכון בקשת שירות',
    body: `הסטטוס של בקשתך "${sr.title}" עודכן ל-${status}`,
    data: { serviceRequestId: sr._id },
    channels: ['in_app'],
  });

  res.json({ success: true, data: sr });
});

export const assignServiceRequest = asyncHandler(async (req: Request, res: Response) => {
  const SR = getTenantModel(req.tenantDb!, 'ServiceRequest');
  const { assignedTo } = req.body;
  const sr = await SR.findByIdAndUpdate(req.params.id, { $set: { assignedTo } }, { new: true });
  if (!sr) throw ApiError.notFound('בקשת שירות לא נמצאה');

  // Notify assigned worker
  const Notification = getTenantModel(req.tenantDb!, 'Notification');
  await Notification.create({
    userId: assignedTo,
    type: 'service_request',
    title: 'בקשת שירות שויכה אליך',
    body: `קיבלת בקשת שירות חדשה: ${sr.title}`,
    data: { serviceRequestId: sr._id },
    channels: ['in_app'],
  });

  res.json({ success: true, data: sr });
});

export const getServiceRequestStats = asyncHandler(async (req: Request, res: Response) => {
  const SR = getTenantModel(req.tenantDb!, 'ServiceRequest');
  const filter: Record<string, unknown> = {};
  if (req.query.buildingId) filter.buildingId = req.query.buildingId;

  const [newCount, inProgressCount, completedCount, totalCount] = await Promise.all([
    SR.countDocuments({ ...filter, status: 'new' }),
    SR.countDocuments({ ...filter, status: 'in_progress' }),
    SR.countDocuments({ ...filter, status: 'completed' }),
    SR.countDocuments(filter),
  ]);

  res.json({ success: true, data: { new: newCount, in_progress: inProgressCount, completed: completedCount, total: totalCount } });
});
