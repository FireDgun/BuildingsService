import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getTenantModel } from '../models/getModel.js';
import { ApiError } from '../utils/apiError.js';
import { getPagination, buildPaginatedResponse } from '../utils/paginationHelper.js';
import QRCode from 'qrcode';
import { v4 as uuidv4 } from 'uuid';

export const getQRCodes = asyncHandler(async (req: Request, res: Response) => {
  const QRCodeModel = getTenantModel(req.tenantDb!, 'QRCode');
  const { page, limit, skip } = getPagination(req);

  const filter: Record<string, unknown> = {};
  if (req.query.buildingId) filter.buildingId = req.query.buildingId;
  if (req.query.isActive !== undefined) filter.isActive = req.query.isActive === 'true';

  const [qrCodes, total] = await Promise.all([
    QRCodeModel.find(filter)
      .populate('buildingId', 'name address')
      .populate('createdBy', 'firstName lastName')
      .skip(skip).limit(limit).sort({ createdAt: -1 }),
    QRCodeModel.countDocuments(filter),
  ]);

  res.json(buildPaginatedResponse(qrCodes, total, page, limit));
});

export const getQRCodeById = asyncHandler(async (req: Request, res: Response) => {
  const QRCodeModel = getTenantModel(req.tenantDb!, 'QRCode');
  const qrCode = await QRCodeModel.findById(req.params.id)
    .populate('buildingId', 'name address')
    .populate('createdBy', 'firstName lastName');
  if (!qrCode) throw ApiError.notFound('קוד QR לא נמצא');
  res.json({ success: true, data: qrCode });
});

export const createQRCode = asyncHandler(async (req: Request, res: Response) => {
  const QRCodeModel = getTenantModel(req.tenantDb!, 'QRCode');

  const code = uuidv4();
  const qrImageUrl = await QRCode.toDataURL(code);

  const qrCode = await QRCodeModel.create({
    ...req.body,
    code,
    qrImageUrl,
    createdBy: req.user!.userId,
  });

  res.status(201).json({ success: true, data: qrCode });
});

export const updateQRCode = asyncHandler(async (req: Request, res: Response) => {
  const QRCodeModel = getTenantModel(req.tenantDb!, 'QRCode');
  const qrCode = await QRCodeModel.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true });
  if (!qrCode) throw ApiError.notFound('קוד QR לא נמצא');
  res.json({ success: true, data: qrCode });
});

export const deleteQRCode = asyncHandler(async (req: Request, res: Response) => {
  const QRCodeModel = getTenantModel(req.tenantDb!, 'QRCode');
  const qrCode = await QRCodeModel.findByIdAndUpdate(
    req.params.id,
    { $set: { isActive: false } },
    { new: true },
  );
  if (!qrCode) throw ApiError.notFound('קוד QR לא נמצא');
  res.json({ success: true, data: qrCode });
});

export const generateQR = asyncHandler(async (req: Request, res: Response) => {
  const QRCodeModel = getTenantModel(req.tenantDb!, 'QRCode');
  const { buildingId, location, description } = req.body;

  const code = uuidv4();
  const qrImageUrl = await QRCode.toDataURL(code, {
    width: 400,
    margin: 2,
    color: { dark: '#000000', light: '#ffffff' },
  });

  const qrCode = await QRCodeModel.create({
    buildingId,
    location,
    description,
    code,
    qrImageUrl,
    createdBy: req.user!.userId,
  });

  res.status(201).json({ success: true, data: qrCode });
});

export const regenerateQR = asyncHandler(async (req: Request, res: Response) => {
  const QRCodeModel = getTenantModel(req.tenantDb!, 'QRCode');

  const existing = await QRCodeModel.findById(req.params.id);
  if (!existing) throw ApiError.notFound('קוד QR לא נמצא');

  const newCode = uuidv4();
  const qrImageUrl = await QRCode.toDataURL(newCode, {
    width: 400,
    margin: 2,
    color: { dark: '#000000', light: '#ffffff' },
  });

  existing.code = newCode;
  existing.qrImageUrl = qrImageUrl;
  await existing.save();

  res.json({ success: true, data: existing });
});
