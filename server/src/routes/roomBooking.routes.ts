import { Router } from 'express';
import * as bookingController from '../controllers/roomBooking.controller.js';
import { authorize } from '../middleware/role.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { UserRole, createRoomBookingSchema } from '@buildings-service/shared';

const router = Router();

router.get('/', bookingController.getBookings);
router.get('/availability', bookingController.checkAvailability);
router.get('/:id', bookingController.getBookingById);
router.post('/', validate(createRoomBookingSchema), bookingController.createBooking);
router.patch('/:id/approve', authorize(UserRole.MANAGEMENT_COMPANY, UserRole.COMMITTEE), bookingController.approveBooking);
router.patch('/:id/cancel', bookingController.cancelBooking);

export default router;
