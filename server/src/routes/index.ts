import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.middleware.js';
import { tenantMiddleware } from '../middleware/tenant.middleware.js';

import authRoutes from './auth.routes.js';
import tenantRoutes from './tenant.routes.js';
import userRoutes from './user.routes.js';
import buildingRoutes from './building.routes.js';
import serviceRequestRoutes from './serviceRequest.routes.js';
import paymentRoutes from './payment.routes.js';
import invoiceRoutes from './invoice.routes.js';
import notificationRoutes from './notification.routes.js';
import qrCodeRoutes from './qrCode.routes.js';
import qrScanRoutes from './qrScan.routes.js';
import approvalRoutes from './approval.routes.js';
import roomRoutes from './room.routes.js';
import roomBookingRoutes from './roomBooking.routes.js';
import committeeRoutes from './committee.routes.js';

const router = Router();

// Public routes
router.use('/auth', authRoutes);

// Payment routes (webhook is public, others need auth - handled inside)
router.use('/payments', paymentRoutes);

// Tenant management (requires auth but NOT tenant middleware - operates on master DB)
router.use('/tenants', authMiddleware, tenantRoutes);

// All other routes require auth + tenant context
router.use(authMiddleware);
router.use(tenantMiddleware);

router.use('/users', userRoutes);
router.use('/buildings', buildingRoutes);
router.use('/service-requests', serviceRequestRoutes);
router.use('/invoices', invoiceRoutes);
router.use('/notifications', notificationRoutes);
router.use('/qr-codes', qrCodeRoutes);
router.use('/qr-scans', qrScanRoutes);
router.use('/approvals', approvalRoutes);
router.use('/rooms', roomRoutes);
router.use('/room-bookings', roomBookingRoutes);
router.use('/committee', committeeRoutes);

export default router;
