import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getTenantModel } from '../models/getModel.js';
import { ApiError } from '../utils/apiError.js';
import { getPagination, buildPaginatedResponse } from '../utils/paginationHelper.js';

export const getMessages = asyncHandler(async (req: Request, res: Response) => {
  const CommitteeMessage = getTenantModel(req.tenantDb!, 'CommitteeMessage');
  const { page, limit, skip } = getPagination(req);

  const filter: Record<string, unknown> = {};
  if (req.query.buildingId) filter.buildingId = req.query.buildingId;
  if (req.query.category) filter.category = req.query.category;
  if (req.query.isPinned !== undefined) filter.isPinned = req.query.isPinned === 'true';

  const [messages, total] = await Promise.all([
    CommitteeMessage.find(filter)
      .populate('authorId', 'firstName lastName')
      .populate('buildingId', 'name')
      .skip(skip).limit(limit).sort({ isPinned: -1, createdAt: -1 }),
    CommitteeMessage.countDocuments(filter),
  ]);

  res.json(buildPaginatedResponse(messages, total, page, limit));
});

export const getMessageById = asyncHandler(async (req: Request, res: Response) => {
  const CommitteeMessage = getTenantModel(req.tenantDb!, 'CommitteeMessage');
  const message = await CommitteeMessage.findById(req.params.id)
    .populate('authorId', 'firstName lastName email')
    .populate('buildingId', 'name address')
    .populate('readBy', 'firstName lastName');
  if (!message) throw ApiError.notFound('הודעה לא נמצאה');
  res.json({ success: true, data: message });
});

export const createMessage = asyncHandler(async (req: Request, res: Response) => {
  const CommitteeMessage = getTenantModel(req.tenantDb!, 'CommitteeMessage');
  const message = await CommitteeMessage.create({
    ...req.body,
    authorId: req.user!.userId,
  });
  res.status(201).json({ success: true, data: message });
});

export const updateMessage = asyncHandler(async (req: Request, res: Response) => {
  const CommitteeMessage = getTenantModel(req.tenantDb!, 'CommitteeMessage');
  const message = await CommitteeMessage.findByIdAndUpdate(
    req.params.id,
    { $set: req.body },
    { new: true },
  );
  if (!message) throw ApiError.notFound('הודעה לא נמצאה');
  res.json({ success: true, data: message });
});

export const deleteMessage = asyncHandler(async (req: Request, res: Response) => {
  const CommitteeMessage = getTenantModel(req.tenantDb!, 'CommitteeMessage');
  const message = await CommitteeMessage.findByIdAndDelete(req.params.id);
  if (!message) throw ApiError.notFound('הודעה לא נמצאה');
  res.json({ success: true, message: 'הודעה נמחקה בהצלחה' });
});

export const togglePin = asyncHandler(async (req: Request, res: Response) => {
  const CommitteeMessage = getTenantModel(req.tenantDb!, 'CommitteeMessage');

  const message = await CommitteeMessage.findById(req.params.id);
  if (!message) throw ApiError.notFound('הודעה לא נמצאה');

  message.isPinned = !message.isPinned;
  await message.save();

  res.json({ success: true, data: message });
});

export const markAsRead = asyncHandler(async (req: Request, res: Response) => {
  const CommitteeMessage = getTenantModel(req.tenantDb!, 'CommitteeMessage');

  const message = await CommitteeMessage.findById(req.params.id);
  if (!message) throw ApiError.notFound('הודעה לא נמצאה');

  const userId = req.user!.userId;

  // Add userId to readBy if not already present
  const alreadyRead = message.readBy.some(
    (id: any) => id.toString() === userId.toString(),
  );

  if (!alreadyRead) {
    message.readBy.push(userId);
    await message.save();
  }

  res.json({ success: true, data: message });
});
