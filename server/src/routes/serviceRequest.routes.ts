import { Router } from 'express';
import * as srController from '../controllers/serviceRequest.controller.js';
import { authorize } from '../middleware/role.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { UserRole, createServiceRequestSchema, updateServiceRequestStatusSchema } from '@buildings-service/shared';

const router = Router();

router.get('/', srController.getServiceRequests);
router.get('/stats', authorize(UserRole.MANAGEMENT_COMPANY, UserRole.COMMITTEE), srController.getServiceRequestStats);
router.get('/:id', srController.getServiceRequestById);
router.post('/', authorize(UserRole.RESIDENT, UserRole.COMMITTEE, UserRole.MANAGEMENT_COMPANY), validate(createServiceRequestSchema), srController.createServiceRequest);
router.put('/:id', authorize(UserRole.MANAGEMENT_COMPANY, UserRole.COMMITTEE), srController.updateServiceRequest);
router.patch('/:id/status', authorize(UserRole.MANAGEMENT_COMPANY, UserRole.COMMITTEE, UserRole.MAINTENANCE_WORKER), validate(updateServiceRequestStatusSchema), srController.updateServiceRequestStatus);
router.patch('/:id/assign', authorize(UserRole.MANAGEMENT_COMPANY, UserRole.COMMITTEE), srController.assignServiceRequest);

export default router;
