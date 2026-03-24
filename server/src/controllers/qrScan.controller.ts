import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getTenantModel } from '../models/getModel.js';
import { ApiError } from '../utils/apiError.js';
import { getPagination, buildPaginatedResponse } from '../utils/paginationHelper.js';

export const recordScan = asyncHandler(async (req: Request, res: Response) => {
  const QRCodeModel = getTenantModel(req.tenantDb!, 'QRCode');
  const QRScan = getTenantModel(req.tenantDb!, 'QRScan');

  const { code, location, notes, scanType } = req.body;

  const qrCode = await QRCodeModel.findOne({ code, isActive: true });
  if (!qrCode) throw ApiError.notFound('קוד QR לא נמצא או לא פעיל');

  const scan = await QRScan.create({
    qrCodeId: qrCode._id,
    scannedBy: req.user!.userId,
    buildingId: qrCode.buildingId,
    scannedAt: new Date(),
    location: location || undefined,
    notes,
    scanType: scanType || 'check_in',
  });

  res.status(201).json({ success: true, data: scan });
});

export const getScans = asyncHandler(async (req: Request, res: Response) => {
  const QRScan = getTenantModel(req.tenantDb!, 'QRScan');
  const { page, limit, skip } = getPagination(req);

  const filter: Record<string, unknown> = {};
  if (req.query.buildingId) filter.buildingId = req.query.buildingId;
  if (req.query.qrCodeId) filter.qrCodeId = req.query.qrCodeId;
  if (req.query.scannedBy) filter.scannedBy = req.query.scannedBy;
  if (req.query.scanType) filter.scanType = req.query.scanType;

  if (req.query.from || req.query.to) {
    filter.scannedAt = {};
    if (req.query.from) (filter.scannedAt as Record<string, unknown>).$gte = new Date(req.query.from as string);
    if (req.query.to) (filter.scannedAt as Record<string, unknown>).$lte = new Date(req.query.to as string);
  }

  const [scans, total] = await Promise.all([
    QRScan.find(filter)
      .populate('qrCodeId', 'location description code')
      .populate('scannedBy', 'firstName lastName')
      .populate('buildingId', 'name')
      .skip(skip).limit(limit).sort({ scannedAt: -1 }),
    QRScan.countDocuments(filter),
  ]);

  res.json(buildPaginatedResponse(scans, total, page, limit));
});

export const getScanById = asyncHandler(async (req: Request, res: Response) => {
  const QRScan = getTenantModel(req.tenantDb!, 'QRScan');
  const scan = await QRScan.findById(req.params.id)
    .populate('qrCodeId', 'location description code')
    .populate('scannedBy', 'firstName lastName email phone')
    .populate('buildingId', 'name address');
  if (!scan) throw ApiError.notFound('סריקה לא נמצאה');
  res.json({ success: true, data: scan });
});

export const getAttendanceReport = asyncHandler(async (req: Request, res: Response) => {
  const QRScan = getTenantModel(req.tenantDb!, 'QRScan');

  const filter: Record<string, unknown> = {};
  if (req.query.buildingId) filter.buildingId = req.query.buildingId;

  if (req.query.from || req.query.to) {
    filter.scannedAt = {};
    if (req.query.from) (filter.scannedAt as Record<string, unknown>).$gte = new Date(req.query.from as string);
    if (req.query.to) (filter.scannedAt as Record<string, unknown>).$lte = new Date(req.query.to as string);
  }

  const report = await QRScan.aggregate([
    { $match: filter },
    {
      $group: {
        _id: {
          worker: '$scannedBy',
          date: { $dateToString: { format: '%Y-%m-%d', date: '$scannedAt' } },
        },
        scans: { $sum: 1 },
        firstScan: { $min: '$scannedAt' },
        lastScan: { $max: '$scannedAt' },
        scanTypes: { $push: '$scanType' },
      },
    },
    {
      $lookup: {
        from: 'users',
        localField: '_id.worker',
        foreignField: '_id',
        as: 'workerInfo',
      },
    },
    { $unwind: { path: '$workerInfo', preserveNullAndEmptyArrays: true } },
    {
      $project: {
        _id: 0,
        workerId: '$_id.worker',
        date: '$_id.date',
        workerName: {
          $concat: [
            { $ifNull: ['$workerInfo.firstName', ''] },
            ' ',
            { $ifNull: ['$workerInfo.lastName', ''] },
          ],
        },
        scans: 1,
        firstScan: 1,
        lastScan: 1,
        scanTypes: 1,
      },
    },
    { $sort: { date: -1, workerName: 1 } },
  ]);

  res.json({ success: true, data: report });
});
