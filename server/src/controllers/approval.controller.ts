import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getTenantModel } from '../models/getModel.js';
import { ApiError } from '../utils/apiError.js';
import { getPagination, buildPaginatedResponse } from '../utils/paginationHelper.js';

export const getApprovals = asyncHandler(async (req: Request, res: Response) => {
  const BuildingApproval = getTenantModel(req.tenantDb!, 'BuildingApproval');
  const { page, limit, skip } = getPagination(req);

  const filter: Record<string, unknown> = {};
  if (req.query.buildingId) filter.buildingId = req.query.buildingId;
  if (req.query.status) filter.status = req.query.status;
  if (req.query.type) filter.type = req.query.type;

  const [approvals, total] = await Promise.all([
    BuildingApproval.find(filter)
      .populate('buildingId', 'name address')
      .populate('assignedTo', 'firstName lastName')
      .populate('createdBy', 'firstName lastName')
      .skip(skip).limit(limit).sort({ nextDueDate: 1 }),
    BuildingApproval.countDocuments(filter),
  ]);

  res.json(buildPaginatedResponse(approvals, total, page, limit));
});

export const getApprovalById = asyncHandler(async (req: Request, res: Response) => {
  const BuildingApproval = getTenantModel(req.tenantDb!, 'BuildingApproval');
  const approval = await BuildingApproval.findById(req.params.id)
    .populate('buildingId', 'name address')
    .populate('assignedTo', 'firstName lastName email phone')
    .populate('createdBy', 'firstName lastName')
    .populate('history.completedBy', 'firstName lastName');
  if (!approval) throw ApiError.notFound('אישור לא נמצא');
  res.json({ success: true, data: approval });
});

export const createApproval = asyncHandler(async (req: Request, res: Response) => {
  const BuildingApproval = getTenantModel(req.tenantDb!, 'BuildingApproval');
  const approval = await BuildingApproval.create({
    ...req.body,
    createdBy: req.user!.userId,
  });
  res.status(201).json({ success: true, data: approval });
});

export const updateApproval = asyncHandler(async (req: Request, res: Response) => {
  const BuildingApproval = getTenantModel(req.tenantDb!, 'BuildingApproval');
  const approval = await BuildingApproval.findByIdAndUpdate(
    req.params.id,
    { $set: req.body },
    { new: true },
  );
  if (!approval) throw ApiError.notFound('אישור לא נמצא');
  res.json({ success: true, data: approval });
});

export const deleteApproval = asyncHandler(async (req: Request, res: Response) => {
  const BuildingApproval = getTenantModel(req.tenantDb!, 'BuildingApproval');
  const approval = await BuildingApproval.findByIdAndDelete(req.params.id);
  if (!approval) throw ApiError.notFound('אישור לא נמצא');
  res.json({ success: true, message: 'אישור נמחק בהצלחה' });
});

function computeNextDueDate(currentDate: Date, frequency: string): Date {
  const next = new Date(currentDate);
  switch (frequency) {
    case 'monthly':
      next.setMonth(next.getMonth() + 1);
      break;
    case 'quarterly':
      next.setMonth(next.getMonth() + 3);
      break;
    case 'semi_annual':
      next.setMonth(next.getMonth() + 6);
      break;
    case 'annual':
      next.setFullYear(next.getFullYear() + 1);
      break;
    case 'one_time':
      // No next due date for one-time approvals
      break;
  }
  return next;
}

export const completeApproval = asyncHandler(async (req: Request, res: Response) => {
  const BuildingApproval = getTenantModel(req.tenantDb!, 'BuildingApproval');

  const approval = await BuildingApproval.findById(req.params.id);
  if (!approval) throw ApiError.notFound('אישור לא נמצא');

  const { notes, documentUrl } = req.body;
  const now = new Date();

  // Add to history
  approval.history.push({
    completedAt: now,
    completedBy: req.user!.userId,
    status: 'approved',
    documentUrl: documentUrl || undefined,
    notes: notes || undefined,
  });

  // Update last completed date
  approval.lastCompletedDate = now;
  approval.status = 'approved';

  // Compute next due date based on frequency
  if (approval.frequency !== 'one_time') {
    approval.nextDueDate = computeNextDueDate(now, approval.frequency);
    approval.status = 'pending';
  }

  await approval.save();

  res.json({ success: true, data: approval });
});

export const getUpcoming = asyncHandler(async (req: Request, res: Response) => {
  const BuildingApproval = getTenantModel(req.tenantDb!, 'BuildingApproval');

  const daysAhead = parseInt(req.query.days as string) || 30;
  const futureDate = new Date();
  futureDate.setDate(futureDate.getDate() + daysAhead);

  const filter: Record<string, unknown> = {
    nextDueDate: { $lte: futureDate },
    status: { $in: ['pending', 'in_progress', 'overdue'] },
  };
  if (req.query.buildingId) filter.buildingId = req.query.buildingId;

  const approvals = await BuildingApproval.find(filter)
    .populate('buildingId', 'name address')
    .populate('assignedTo', 'firstName lastName')
    .sort({ nextDueDate: 1 });

  res.json({ success: true, data: approvals });
});
