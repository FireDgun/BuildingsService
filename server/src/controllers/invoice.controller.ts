import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getTenantModel } from '../models/getModel.js';
import { ApiError } from '../utils/apiError.js';
import { getPagination, buildPaginatedResponse } from '../utils/paginationHelper.js';

export const getInvoices = asyncHandler(async (req: Request, res: Response) => {
  const Invoice = getTenantModel(req.tenantDb!, 'Invoice');
  const { page, limit, skip } = getPagination(req);

  const filter: Record<string, unknown> = {};
  if (req.query.buildingId) filter.buildingId = req.query.buildingId;
  if (req.query.status) filter.status = req.query.status;
  if (req.query.period) filter.period = req.query.period;

  const [invoices, total] = await Promise.all([
    Invoice.find(filter)
      .populate('buildingId', 'name address')
      .populate('generatedBy', 'firstName lastName')
      .skip(skip).limit(limit).sort({ createdAt: -1 }),
    Invoice.countDocuments(filter),
  ]);

  res.json(buildPaginatedResponse(invoices, total, page, limit));
});

export const getInvoiceById = asyncHandler(async (req: Request, res: Response) => {
  const Invoice = getTenantModel(req.tenantDb!, 'Invoice');
  const invoice = await Invoice.findById(req.params.id)
    .populate('buildingId', 'name address')
    .populate('generatedBy', 'firstName lastName')
    .populate('items.apartmentId', 'number floor')
    .populate('items.userId', 'firstName lastName email');
  if (!invoice) throw ApiError.notFound('חשבונית לא נמצאה');
  res.json({ success: true, data: invoice });
});

export const createInvoice = asyncHandler(async (req: Request, res: Response) => {
  const Invoice = getTenantModel(req.tenantDb!, 'Invoice');
  const invoice = await Invoice.create({
    ...req.body,
    generatedBy: req.user!.userId,
  });
  res.status(201).json({ success: true, data: invoice });
});

export const updateInvoice = asyncHandler(async (req: Request, res: Response) => {
  const Invoice = getTenantModel(req.tenantDb!, 'Invoice');
  const invoice = await Invoice.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true });
  if (!invoice) throw ApiError.notFound('חשבונית לא נמצאה');
  res.json({ success: true, data: invoice });
});

export const deleteInvoice = asyncHandler(async (req: Request, res: Response) => {
  const Invoice = getTenantModel(req.tenantDb!, 'Invoice');
  const invoice = await Invoice.findById(req.params.id);
  if (!invoice) throw ApiError.notFound('חשבונית לא נמצאה');
  if (invoice.status !== 'draft') throw ApiError.badRequest('ניתן למחוק רק חשבוניות בסטטוס טיוטה');
  await Invoice.findByIdAndDelete(req.params.id);
  res.json({ success: true, message: 'חשבונית נמחקה בהצלחה' });
});

export const generateInvoice = asyncHandler(async (req: Request, res: Response) => {
  const { buildingId, period, dueDate } = req.body;

  const Building = getTenantModel(req.tenantDb!, 'Building');
  const Apartment = getTenantModel(req.tenantDb!, 'Apartment');
  const Invoice = getTenantModel(req.tenantDb!, 'Invoice');
  const Payment = getTenantModel(req.tenantDb!, 'Payment');

  const building = await Building.findById(buildingId);
  if (!building) throw ApiError.notFound('בניין לא נמצא');

  const monthlyFee = building.monthlyFee;
  if (!monthlyFee || monthlyFee <= 0) throw ApiError.badRequest('לא הוגדר תשלום חודשי לבניין');

  const apartments = await Apartment.find({ buildingId }).populate('residents');
  if (apartments.length === 0) throw ApiError.badRequest('לא נמצאו דירות בבניין');

  const items: Array<{
    apartmentId: unknown;
    userId: unknown;
    description: string;
    amount: number;
  }> = [];

  for (const apt of apartments) {
    const primaryResident = apt.residents?.[0];
    items.push({
      apartmentId: apt._id,
      userId: primaryResident?._id || null,
      description: `ועד בית - דירה ${apt.number} - ${period}`,
      amount: monthlyFee,
    });
  }

  const totalAmount = items.reduce((sum, item) => sum + item.amount, 0);
  const invoiceNumber = `INV-${buildingId.toString().slice(-4)}-${period}-${Date.now().toString().slice(-6)}`;

  const invoice = await Invoice.create({
    buildingId,
    invoiceNumber,
    period,
    generatedBy: req.user!.userId,
    items,
    totalAmount,
    dueDate: new Date(dueDate),
    status: 'draft',
  });

  // Create payment records for each apartment
  const payments = [];
  for (const item of items) {
    if (!item.userId) continue;
    const payment = await Payment.create({
      buildingId,
      apartmentId: item.apartmentId,
      userId: item.userId,
      invoiceId: invoice._id,
      type: 'committee_fee',
      amount: item.amount,
      description: item.description,
      period,
      dueDate: new Date(dueDate),
      status: 'pending',
    });
    payments.push(payment);
  }

  res.status(201).json({ success: true, data: { invoice, paymentsCreated: payments.length } });
});

export const sendInvoice = asyncHandler(async (req: Request, res: Response) => {
  const Invoice = getTenantModel(req.tenantDb!, 'Invoice');
  const Notification = getTenantModel(req.tenantDb!, 'Notification');

  const invoice = await Invoice.findById(req.params.id).populate('items.userId', 'firstName lastName');
  if (!invoice) throw ApiError.notFound('חשבונית לא נמצאה');
  if (invoice.status === 'cancelled') throw ApiError.badRequest('לא ניתן לשלוח חשבונית שבוטלה');

  invoice.status = invoice.status === 'draft' ? 'sent' : invoice.status;
  invoice.sentAt = new Date();
  await invoice.save();

  // Notify each resident on the invoice
  const notifiedUserIds = new Set<string>();
  for (const item of invoice.items) {
    if (!item.userId) continue;
    const userIdStr = item.userId.toString();
    if (notifiedUserIds.has(userIdStr)) continue;
    notifiedUserIds.add(userIdStr);

    await Notification.create({
      userId: item.userId,
      type: 'payment',
      title: 'חשבונית חדשה',
      body: `חשבונית ${invoice.invoiceNumber} לתקופה ${invoice.period} נשלחה אליך`,
      data: { invoiceId: invoice._id },
      channels: ['in_app'],
    });
  }

  res.json({ success: true, data: invoice });
});
