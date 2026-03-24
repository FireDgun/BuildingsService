import { Router } from 'express';
import * as qrCodeController from '../controllers/qrCode.controller.js';

import { authorize } from '../middleware/role.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { UserRole, createQRCodeSchema, recordQRScanSchema } from '@buildings-service/shared';

const router = Router();

// QR Codes
router.get('/', authorize(UserRole.MANAGEMENT_COMPANY, UserRole.COMMITTEE), qrCodeController.getQRCodes);
router.get('/:id', authorize(UserRole.MANAGEMENT_COMPANY, UserRole.COMMITTEE), qrCodeController.getQRCodeById);
router.post('/', authorize(UserRole.MANAGEMENT_COMPANY, UserRole.COMMITTEE), validate(createQRCodeSchema), qrCodeController.createQRCode);
router.put('/:id', authorize(UserRole.MANAGEMENT_COMPANY, UserRole.COMMITTEE), qrCodeController.updateQRCode);
router.get('/:id/print', authorize(UserRole.MANAGEMENT_COMPANY, UserRole.COMMITTEE), qrCodeController.generateQR);

export default router;
