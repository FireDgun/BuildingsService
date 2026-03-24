import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getTenantModel } from '../models/getModel.js';
import { ApiError } from '../utils/apiError.js';
import { getPagination, buildPaginatedResponse } from '../utils/paginationHelper.js';
import { hashPassword } from '../services/auth.service.js';

const USER_SAFE_FIELDS = '-passwordHash -refreshToken';

export const getMe = asyncHandler(async (req: Request, res: Response) => {
  const User = getTenantModel(req.tenantDb!, 'User');
  const user = await User.findById(req.user!.userId).select(USER_SAFE_FIELDS);
  if (!user) throw ApiError.notFound('משתמש לא נמצא');
  res.json({ success: true, data: user });
});

export const updateMe = asyncHandler(async (req: Request, res: Response) => {
  const User = getTenantModel(req.tenantDb!, 'User');
  const { firstName, lastName, phone, avatar } = req.body;
  const user = await User.findByIdAndUpdate(
    req.user!.userId,
    { $set: { firstName, lastName, phone, avatar } },
    { new: true },
  ).select(USER_SAFE_FIELDS);
  if (!user) throw ApiError.notFound('משתמש לא נמצא');
  res.json({ success: true, data: user });
});

export const registerPushToken = asyncHandler(async (req: Request, res: Response) => {
  const User = getTenantModel(req.tenantDb!, 'User');
  const { pushToken } = req.body;
  await User.findByIdAndUpdate(req.user!.userId, { $addToSet: { pushTokens: pushToken } });
  res.json({ success: true, message: 'טוקן push נרשם בהצלחה' });
});

export const getUsers = asyncHandler(async (req: Request, res: Response) => {
  const User = getTenantModel(req.tenantDb!, 'User');
  const { page, limit, skip } = getPagination(req);

  const filter: Record<string, unknown> = {};
  if (req.query.role) filter.role = req.query.role;
  if (req.query.buildingId) filter.buildingId = req.query.buildingId;
  if (req.query.isActive !== undefined) filter.isActive = req.query.isActive === 'true';
  if (req.query.search) {
    const search = new RegExp(req.query.search as string, 'i');
    filter.$or = [{ firstName: search }, { lastName: search }, { email: search }];
  }

  const [users, total] = await Promise.all([
    User.find(filter).select(USER_SAFE_FIELDS).skip(skip).limit(limit).sort({ createdAt: -1 }),
    User.countDocuments(filter),
  ]);

  res.json(buildPaginatedResponse(users, total, page, limit));
});

export const getUserById = asyncHandler(async (req: Request, res: Response) => {
  const User = getTenantModel(req.tenantDb!, 'User');
  const user = await User.findById(req.params.id).select(USER_SAFE_FIELDS);
  if (!user) throw ApiError.notFound('משתמש לא נמצא');
  res.json({ success: true, data: user });
});

export const createUser = asyncHandler(async (req: Request, res: Response) => {
  const User = getTenantModel(req.tenantDb!, 'User');
  const { email, password, firstName, lastName, phone, role, buildingId, apartmentId } = req.body;

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) throw ApiError.conflict('אימייל זה כבר רשום');

  const passwordHash = await hashPassword(password);
  const user = await User.create({
    email: email.toLowerCase(), passwordHash, firstName, lastName, phone, role, buildingId, apartmentId,
  });

  const safeUser = user.toObject();
  delete safeUser.passwordHash;
  delete safeUser.refreshToken;
  res.status(201).json({ success: true, data: safeUser });
});

export const updateUser = asyncHandler(async (req: Request, res: Response) => {
  const User = getTenantModel(req.tenantDb!, 'User');
  const updateData = { ...req.body };
  delete updateData.passwordHash;
  delete updateData.refreshToken;

  const user = await User.findByIdAndUpdate(req.params.id, { $set: updateData }, { new: true }).select(USER_SAFE_FIELDS);
  if (!user) throw ApiError.notFound('משתמש לא נמצא');
  res.json({ success: true, data: user });
});

export const changeUserRole = asyncHandler(async (req: Request, res: Response) => {
  const User = getTenantModel(req.tenantDb!, 'User');
  const { role } = req.body;
  const user = await User.findByIdAndUpdate(req.params.id, { $set: { role } }, { new: true }).select(USER_SAFE_FIELDS);
  if (!user) throw ApiError.notFound('משתמש לא נמצא');
  res.json({ success: true, data: user });
});

export const deactivateUser = asyncHandler(async (req: Request, res: Response) => {
  const User = getTenantModel(req.tenantDb!, 'User');
  const user = await User.findByIdAndUpdate(req.params.id, { $set: { isActive: false } }, { new: true }).select(USER_SAFE_FIELDS);
  if (!user) throw ApiError.notFound('משתמש לא נמצא');
  res.json({ success: true, data: user });
});
