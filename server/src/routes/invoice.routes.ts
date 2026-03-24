import { Router } from 'express';
import * as invoiceController from '../controllers/invoice.controller.js';
import { authorize } from '../middleware/role.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { UserRole, generateInvoiceSchema } from '@buildings-service/shared';

const router = Router();

router.get('/', authorize(UserRole.MANAGEMENT_COMPANY, UserRole.COMMITTEE), invoiceController.getInvoices);
router.get('/:id', invoiceController.getInvoiceById);
router.post('/generate', authorize(UserRole.MANAGEMENT_COMPANY, UserRole.COMMITTEE), validate(generateInvoiceSchema), invoiceController.generateInvoice);
router.post('/:id/send', authorize(UserRole.MANAGEMENT_COMPANY, UserRole.COMMITTEE), invoiceController.sendInvoice);

export default router;
