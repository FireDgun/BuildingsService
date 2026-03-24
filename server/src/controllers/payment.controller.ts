import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getTenantModel } from '../models/getModel.js';
import { ApiError } from '../utils/apiError.js';
import { getPagination, buildPaginatedResponse } from '../utils/paginationHelper.js';
import * as growService from '../services/grow.service.js';
import { getMasterDb, getTenantDb } from '../config/db.js';
import { TenantSchema } from '../models/master/tenant.model.js';
import { UserRole } from '@buildings-service/shared';
import { logger } from '../utils/logger.js';

export const getPayments = asyncHandler(async (req: Request, res: Response) => {
  const Payment = getTenantModel(req.tenantDb!, 'Payment');
  const { page, limit, skip } = getPagination(req);

  const filter: Record<string, unknown> = {};
  if (req.query.buildingId) filter.buildingId = req.query.buildingId;
  if (req.query.status) filter.status = req.query.status;
  if (req.query.period) filter.period = req.query.period;

  if (req.user!.role === UserRole.RESIDENT) {
    filter.userId = req.user!.userId;
  }

  const [payments, total] = await Promise.all([
    Payment.find(filter)
      .populate('userId', 'firstName lastName email')
      .populate('apartmentId', 'number floor')
      .skip(skip).limit(limit).sort({ createdAt: -1 }),
    Payment.countDocuments(filter),
  ]);

  res.json(buildPaginatedResponse(payments, total, page, limit));
});

export const getPaymentById = asyncHandler(async (req: Request, res: Response) => {
  const Payment = getTenantModel(req.tenantDb!, 'Payment');
  const payment = await Payment.findById(req.params.id)
    .populate('userId', 'firstName lastName email phone')
    .populate('apartmentId', 'number floor');
  if (!payment) throw ApiError.notFound('תשלום לא נמצא');
  res.json({ success: true, data: payment });
});

export const createPaymentProcess = asyncHandler(async (req: Request, res: Response) => {
  const { paymentId } = req.body;
  const Payment = getTenantModel(req.tenantDb!, 'Payment');
  const User = getTenantModel(req.tenantDb!, 'User');

  const payment = await Payment.findById(paymentId);
  if (!payment) throw ApiError.notFound('תשלום לא נמצא');
  if (payment.status === 'completed') throw ApiError.badRequest('התשלום כבר בוצע');

  const user = await User.findById(payment.userId);
  if (!user) throw ApiError.notFound('משתמש לא נמצא');

  const result = await growService.createPaymentProcess(req.user!.tenantId, {
    fullName: `${user.firstName} ${user.lastName}`,
    email: user.email,
    phone: user.phone || '',
    sum: payment.amount,
    description: payment.description || `תשלום ועד בית - ${payment.period || ''}`,
    customFields: {
      cField1: payment._id.toString(),
      cField2: req.user!.tenantId,
      cField5: 'buildingsService',
    },
  });

  payment.status = 'processing';
  payment.grow = {
    ...payment.grow,
    paymentUrl: result.paymentUrl,
    processId: result.processId,
    processToken: result.processToken,
  };
  await payment.save();

  res.json({ success: true, data: { paymentUrl: result.paymentUrl } });
});

export const paymentWebhook = asyncHandler(async (req: Request, res: Response) => {
  const payload = req.body.data || req.body;
  logger.info('Payment webhook received:', JSON.stringify(payload));

  const paymentId = payload.customFields?.cField1;
  const tenantId = payload.customFields?.cField2;

  if (!paymentId || !tenantId) {
    logger.warn('Webhook missing paymentId or tenantId');
    res.status(200).send('OK');
    return;
  }

  const masterDb = getMasterDb();
  const TenantModel = masterDb.models.Tenant || masterDb.model('Tenant', TenantSchema);
  const tenant = await TenantModel.findById(tenantId);
  if (!tenant) {
    logger.warn(`Webhook: tenant not found: ${tenantId}`);
    res.status(200).send('OK');
    return;
  }

  const tenantDb = getTenantDb(tenant.dbName);
  const Payment = getTenantModel(tenantDb, 'Payment');
  const payment = await Payment.findById(paymentId);

  if (!payment) {
    logger.warn(`Webhook: payment not found: ${paymentId}`);
    res.status(200).send('OK');
    return;
  }

  if (payload.status === 'שולם' || payload.statusCode === 1) {
    payment.status = 'completed';
    payment.paidAt = new Date();
    payment.grow = {
      transactionCode: payload.transactionId?.toString(),
      processId: payload.processId?.toString(),
      processToken: payload.processToken,
      asmachta: payload.asmachta?.toString(),
      cardSuffix: payload.cardSuffix?.toString(),
      cardBrand: payload.cardBrand,
      paymentUrl: payment.grow?.paymentUrl,
    };
    await payment.save();

    // Approve the transaction
    try {
      await growService.approveTransaction(tenantId, {
        transactionId: payload.transactionId?.toString(),
        transactionToken: payload.transactionToken,
        transactionTypeId: payload.transactionTypeId?.toString(),
        paymentType: payload.paymentType?.toString(),
        sum: payload.sum?.toString(),
        firstPaymentSum: payload.firstPaymentSum?.toString(),
        periodicalPaymentSum: payload.periodicalPaymentSum?.toString(),
        paymentsNum: payload.paymentsNum?.toString(),
        allPaymentsNum: payload.allPaymentsNum?.toString(),
        paymentDate: payload.paymentDate,
        asmachta: payload.asmachta?.toString(),
        description: payload.description || payment.description || '',
        fullName: payload.fullName || '',
        payerPhone: payload.payerPhone?.toString(),
        payerEmail: payload.payerEmail || '',
        cardSuffix: payload.cardSuffix?.toString(),
        cardType: payload.cardType || '',
        cardTypeCode: payload.cardTypeCode?.toString(),
        cardBrand: payload.cardBrand || '',
        cardBrandCode: payload.cardBrandCode?.toString(),
        cardExp: payload.cardExp?.toString(),
        processId: payload.processId?.toString(),
        processToken: payload.processToken || '',
      });
    } catch (err: any) {
      logger.error(`Failed to approve transaction: ${err.message}`);
    }

    // Update invoice if linked
    if (payment.invoiceId) {
      const Invoice = getTenantModel(tenantDb, 'Invoice');
      const invoice = await Invoice.findById(payment.invoiceId);
      if (invoice) {
        invoice.paidAmount = (invoice.paidAmount || 0) + payment.amount;
        invoice.status = invoice.paidAmount >= invoice.totalAmount ? 'paid' : 'partially_paid';
        await invoice.save();
      }
    }

    // Notify resident
    const Notification = getTenantModel(tenantDb, 'Notification');
    await Notification.create({
      userId: payment.userId,
      type: 'payment',
      title: 'התשלום התקבל',
      body: `תשלום בסך ${payment.amount} ₪ התקבל בהצלחה`,
      data: { paymentId: payment._id },
      channels: ['in_app'],
    });

    logger.info(`Payment ${paymentId} completed successfully`);
  } else {
    payment.status = 'failed';
    await payment.save();
    logger.warn(`Payment ${paymentId} failed: ${payload.status}`);
  }

  res.status(200).send('OK');
});

export const getPaymentSummary = asyncHandler(async (req: Request, res: Response) => {
  const Payment = getTenantModel(req.tenantDb!, 'Payment');
  const filter: Record<string, unknown> = {};
  if (req.query.buildingId) filter.buildingId = req.query.buildingId;

  const [totalPending, totalCompleted, totalFailed, sumCompleted, sumPending] = await Promise.all([
    Payment.countDocuments({ ...filter, status: 'pending' }),
    Payment.countDocuments({ ...filter, status: 'completed' }),
    Payment.countDocuments({ ...filter, status: 'failed' }),
    Payment.aggregate([{ $match: { ...filter, status: 'completed' } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
    Payment.aggregate([{ $match: { ...filter, status: 'pending' } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
  ]);

  res.json({
    success: true,
    data: {
      totalPending,
      totalCompleted,
      totalFailed,
      sumCompleted: sumCompleted[0]?.total || 0,
      sumPending: sumPending[0]?.total || 0,
    },
  });
});

export const getResidentPaymentSummary = asyncHandler(async (req: Request, res: Response) => {
  const Payment = getTenantModel(req.tenantDb!, 'Payment');
  const userId = req.user!.userId;

  const payments = await Payment.find({ userId }).sort({ dueDate: -1 });

  const paid = payments.filter(p => p.status === 'completed');
  const pending = payments.filter(p => p.status === 'pending');
  const upcoming = payments.filter(p => p.status === 'pending' && new Date(p.dueDate) > new Date());

  res.json({
    success: true,
    data: {
      paid: { count: paid.length, total: paid.reduce((s: number, p: any) => s + p.amount, 0) },
      pending: { count: pending.length, total: pending.reduce((s: number, p: any) => s + p.amount, 0) },
      upcoming: { count: upcoming.length, total: upcoming.reduce((s: number, p: any) => s + p.amount, 0) },
      recentPayments: payments.slice(0, 10),
    },
  });
});
