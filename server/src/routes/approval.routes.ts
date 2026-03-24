import { Router } from 'express';
import * as approvalController from '../controllers/approval.controller.js';
import { authorize } from '../middleware/role.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { UserRole, createApprovalSchema } from '@buildings-service/shared';

const router = Router();

router.get('/', authorize(UserRole.MANAGEMENT_COMPANY, UserRole.COMMITTEE), approvalController.getApprovals);
router.get('/upcoming', authorize(UserRole.MANAGEMENT_COMPANY, UserRole.COMMITTEE), approvalController.getUpcoming);
router.get('/:id', authorize(UserRole.MANAGEMENT_COMPANY, UserRole.COMMITTEE), approvalController.getApprovalById);
router.post('/', authorize(UserRole.MANAGEMENT_COMPANY), validate(createApprovalSchema), approvalController.createApproval);
router.put('/:id', authorize(UserRole.MANAGEMENT_COMPANY, UserRole.COMMITTEE), approvalController.updateApproval);
router.patch('/:id/complete', authorize(UserRole.MANAGEMENT_COMPANY, UserRole.COMMITTEE), approvalController.completeApproval);

export default router;
