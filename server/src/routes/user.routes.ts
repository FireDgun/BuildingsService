import { Router } from 'express';
import * as userController from '../controllers/user.controller.js';
import { authorize } from '../middleware/role.middleware.js';
import { UserRole } from '@buildings-service/shared';

const router = Router();

router.get('/me', userController.getMe);
router.put('/me', userController.updateMe);
router.put('/me/push-token', userController.registerPushToken);
router.get('/', authorize(UserRole.MANAGEMENT_COMPANY, UserRole.COMMITTEE), userController.getUsers);
router.get('/:id', authorize(UserRole.MANAGEMENT_COMPANY, UserRole.COMMITTEE), userController.getUserById);
router.post('/', authorize(UserRole.MANAGEMENT_COMPANY), userController.createUser);
router.put('/:id', authorize(UserRole.MANAGEMENT_COMPANY), userController.updateUser);
router.patch('/:id/role', authorize(UserRole.MANAGEMENT_COMPANY), userController.changeUserRole);
router.delete('/:id', authorize(UserRole.MANAGEMENT_COMPANY), userController.deactivateUser);

export default router;
