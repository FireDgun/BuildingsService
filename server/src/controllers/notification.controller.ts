import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getTenantModel } from '../models/getModel.js';
import { ApiError } from '../utils/apiError.js';
import { getPagination, buildPaginatedResponse } from '../utils/paginationHelper.js';

export const getNotifications = asyncHandler(async (req: Request, res: Response) => {
  const Notification = getTenantModel(req.tenantDb!, 'Notification');
  const { page, limit, skip } = getPagination(req);

  const filter: Record<string, unknown> = { userId: req.user!.userId };
  if (req.query.isRead !== undefined) filter.isRead = req.query.isRead === 'true';
  if (req.query.type) filter.type = req.query.type;

  const [notifications, total] = await Promise.all([
    Notification.find(filter).skip(skip).limit(limit).sort({ createdAt: -1 }),
    Notification.countDocuments(filter),
  ]);

  res.json(buildPaginatedResponse(notifications, total, page, limit));
});

export const markAsRead = asyncHandler(async (req: Request, res: Response) => {
  const Notification = getTenantModel(req.tenantDb!, 'Notification');
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, userId: req.user!.userId },
    { $set: { isRead: true, readAt: new Date() } },
    { new: true },
  );
  if (!notification) throw ApiError.notFound('התראה לא נמצאה');
  res.json({ success: true, data: notification });
});

export const markAllAsRead = asyncHandler(async (req: Request, res: Response) => {
  const Notification = getTenantModel(req.tenantDb!, 'Notification');
  const result = await Notification.updateMany(
    { userId: req.user!.userId, isRead: false },
    { $set: { isRead: true, readAt: new Date() } },
  );
  res.json({ success: true, data: { modifiedCount: result.modifiedCount } });
});

export const getUnreadCount = asyncHandler(async (req: Request, res: Response) => {
  const Notification = getTenantModel(req.tenantDb!, 'Notification');
  const count = await Notification.countDocuments({ userId: req.user!.userId, isRead: false });
  res.json({ success: true, data: { count } });
});
