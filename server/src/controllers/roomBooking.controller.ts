import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getTenantModel } from '../models/getModel.js';
import { ApiError } from '../utils/apiError.js';
import { getPagination, buildPaginatedResponse } from '../utils/paginationHelper.js';

export const getBookings = asyncHandler(async (req: Request, res: Response) => {
  const RoomBooking = getTenantModel(req.tenantDb!, 'RoomBooking');
  const { page, limit, skip } = getPagination(req);

  const filter: Record<string, unknown> = {};
  if (req.query.buildingId) filter.buildingId = req.query.buildingId;
  if (req.query.roomId) filter.roomId = req.query.roomId;
  if (req.query.status) filter.status = req.query.status;
  if (req.query.bookedBy) filter.bookedBy = req.query.bookedBy;

  if (req.query.date) {
    const date = new Date(req.query.date as string);
    const nextDay = new Date(date);
    nextDay.setDate(nextDay.getDate() + 1);
    filter.date = { $gte: date, $lt: nextDay };
  }

  const [bookings, total] = await Promise.all([
    RoomBooking.find(filter)
      .populate('roomId', 'name floor')
      .populate('buildingId', 'name')
      .populate('bookedBy', 'firstName lastName')
      .populate('approvedBy', 'firstName lastName')
      .skip(skip).limit(limit).sort({ date: -1, startTime: 1 }),
    RoomBooking.countDocuments(filter),
  ]);

  res.json(buildPaginatedResponse(bookings, total, page, limit));
});

export const getBookingById = asyncHandler(async (req: Request, res: Response) => {
  const RoomBooking = getTenantModel(req.tenantDb!, 'RoomBooking');
  const booking = await RoomBooking.findById(req.params.id)
    .populate('roomId', 'name floor capacity amenities bookingFee')
    .populate('buildingId', 'name address')
    .populate('bookedBy', 'firstName lastName email phone')
    .populate('approvedBy', 'firstName lastName');
  if (!booking) throw ApiError.notFound('הזמנה לא נמצאה');
  res.json({ success: true, data: booking });
});

export const createBooking = asyncHandler(async (req: Request, res: Response) => {
  const RoomBooking = getTenantModel(req.tenantDb!, 'RoomBooking');
  const Room = getTenantModel(req.tenantDb!, 'Room');

  const { roomId, date, startTime, endTime } = req.body;

  // Validate room exists and is active
  const room = await Room.findById(roomId);
  if (!room) throw ApiError.notFound('חדר לא נמצא');
  if (!room.isActive) throw ApiError.badRequest('החדר אינו פעיל');

  // Check for overlapping bookings
  const bookingDate = new Date(date);
  const nextDay = new Date(bookingDate);
  nextDay.setDate(nextDay.getDate() + 1);

  const overlapping = await RoomBooking.findOne({
    roomId,
    date: { $gte: bookingDate, $lt: nextDay },
    status: { $nin: ['cancelled', 'rejected'] },
    startTime: { $lt: endTime },
    endTime: { $gt: startTime },
  });

  if (overlapping) throw ApiError.conflict('קיימת הזמנה חופפת לחדר זה בזמן המבוקש');

  const initialStatus = room.requiresApproval ? 'pending' : 'approved';

  const booking = await RoomBooking.create({
    ...req.body,
    bookedBy: req.user!.userId,
    status: initialStatus,
    approvedBy: initialStatus === 'approved' ? undefined : undefined,
    approvedAt: initialStatus === 'approved' ? undefined : undefined,
  });

  res.status(201).json({ success: true, data: booking });
});

export const updateBooking = asyncHandler(async (req: Request, res: Response) => {
  const RoomBooking = getTenantModel(req.tenantDb!, 'RoomBooking');
  const booking = await RoomBooking.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true });
  if (!booking) throw ApiError.notFound('הזמנה לא נמצאה');
  res.json({ success: true, data: booking });
});

export const deleteBooking = asyncHandler(async (req: Request, res: Response) => {
  const RoomBooking = getTenantModel(req.tenantDb!, 'RoomBooking');
  const booking = await RoomBooking.findByIdAndDelete(req.params.id);
  if (!booking) throw ApiError.notFound('הזמנה לא נמצאה');
  res.json({ success: true, message: 'הזמנה נמחקה בהצלחה' });
});

export const approveBooking = asyncHandler(async (req: Request, res: Response) => {
  const RoomBooking = getTenantModel(req.tenantDb!, 'RoomBooking');
  const Notification = getTenantModel(req.tenantDb!, 'Notification');

  const booking = await RoomBooking.findById(req.params.id);
  if (!booking) throw ApiError.notFound('הזמנה לא נמצאה');
  if (booking.status !== 'pending') throw ApiError.badRequest('ניתן לאשר רק הזמנות בסטטוס ממתין');

  booking.status = 'approved';
  booking.approvedBy = req.user!.userId;
  booking.approvedAt = new Date();
  await booking.save();

  await Notification.create({
    userId: booking.bookedBy,
    type: 'room_booking',
    title: 'הזמנת חדר אושרה',
    body: `הזמנתך ל-${booking.title} אושרה`,
    data: { bookingId: booking._id },
    channels: ['in_app'],
  });

  res.json({ success: true, data: booking });
});

export const rejectBooking = asyncHandler(async (req: Request, res: Response) => {
  const RoomBooking = getTenantModel(req.tenantDb!, 'RoomBooking');
  const Notification = getTenantModel(req.tenantDb!, 'Notification');

  const booking = await RoomBooking.findById(req.params.id);
  if (!booking) throw ApiError.notFound('הזמנה לא נמצאה');
  if (booking.status !== 'pending') throw ApiError.badRequest('ניתן לדחות רק הזמנות בסטטוס ממתין');

  booking.status = 'rejected';
  booking.notes = req.body.reason || booking.notes;
  await booking.save();

  await Notification.create({
    userId: booking.bookedBy,
    type: 'room_booking',
    title: 'הזמנת חדר נדחתה',
    body: `הזמנתך ל-${booking.title} נדחתה${req.body.reason ? ': ' + req.body.reason : ''}`,
    data: { bookingId: booking._id },
    channels: ['in_app'],
  });

  res.json({ success: true, data: booking });
});

export const cancelBooking = asyncHandler(async (req: Request, res: Response) => {
  const RoomBooking = getTenantModel(req.tenantDb!, 'RoomBooking');

  const booking = await RoomBooking.findById(req.params.id);
  if (!booking) throw ApiError.notFound('הזמנה לא נמצאה');
  if (booking.status === 'cancelled') throw ApiError.badRequest('ההזמנה כבר בוטלה');
  if (booking.status === 'rejected') throw ApiError.badRequest('לא ניתן לבטל הזמנה שנדחתה');

  booking.status = 'cancelled';
  await booking.save();

  res.json({ success: true, data: booking });
});

export const checkAvailability = asyncHandler(async (req: Request, res: Response) => {
  const RoomBooking = getTenantModel(req.tenantDb!, 'RoomBooking');

  const { roomId, date, startTime, endTime } = req.query;

  if (!roomId || !date || !startTime || !endTime) {
    throw ApiError.badRequest('נדרשים roomId, date, startTime, endTime');
  }

  const bookingDate = new Date(date as string);
  const nextDay = new Date(bookingDate);
  nextDay.setDate(nextDay.getDate() + 1);

  const overlapping = await RoomBooking.find({
    roomId,
    date: { $gte: bookingDate, $lt: nextDay },
    status: { $nin: ['cancelled', 'rejected'] },
    startTime: { $lt: endTime },
    endTime: { $gt: startTime },
  }).populate('bookedBy', 'firstName lastName');

  res.json({
    success: true,
    data: {
      available: overlapping.length === 0,
      conflictingBookings: overlapping,
    },
  });
});
