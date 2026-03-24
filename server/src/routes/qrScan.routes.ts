import { Router } from 'express';
import * as qrScanController from '../controllers/qrScan.controller.js';
import { authorize } from '../middleware/role.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { UserRole, recordQRScanSchema } from '@buildings-service/shared';

const router = Router();

router.post('/', authorize(UserRole.MAINTENANCE_WORKER), validate(recordQRScanSchema), qrScanController.recordScan);
router.get('/', authorize(UserRole.MANAGEMENT_COMPANY, UserRole.COMMITTEE), qrScanController.getScans);
router.get('/attendance/:workerId', authorize(UserRole.MANAGEMENT_COMPANY, UserRole.COMMITTEE), qrScanController.getAttendanceReport);

export default router;
