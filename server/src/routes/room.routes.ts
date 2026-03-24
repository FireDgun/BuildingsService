import { Router } from 'express';
import * as roomController from '../controllers/room.controller.js';
import { authorize } from '../middleware/role.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { UserRole, createRoomSchema } from '@buildings-service/shared';

const router = Router();

// Rooms
router.get('/', roomController.getRooms);
router.get('/:id', roomController.getRoomById);
router.post('/', authorize(UserRole.MANAGEMENT_COMPANY, UserRole.COMMITTEE), validate(createRoomSchema), roomController.createRoom);
router.put('/:id', authorize(UserRole.MANAGEMENT_COMPANY, UserRole.COMMITTEE), roomController.updateRoom);

export default router;
