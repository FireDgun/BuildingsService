import { Router } from 'express';
import * as paymentController from '../controllers/payment.controller.js';
import { authMiddleware } from '../middleware/auth.middleware.js';
import { tenantMiddleware } from '../middleware/tenant.middleware.js';
import { authorize } from '../middleware/role.middleware.js';
import { UserRole } from '@buildings-service/shared';

const router = Router();

// Webhook - no auth needed (called by Grow)
router.post('/webhook', paymentController.paymentWebhook);

// Authenticated routes
router.use(authMiddleware, tenantMiddleware);
router.get('/', paymentController.getPayments);
router.get('/summary', authorize(UserRole.MANAGEMENT_COMPANY, UserRole.COMMITTEE), paymentController.getPaymentSummary);
router.get('/resident-summary', authorize(UserRole.RESIDENT), paymentController.getResidentPaymentSummary);
router.get('/:id', paymentController.getPaymentById);
router.post('/create-process', paymentController.createPaymentProcess);

export default router;
