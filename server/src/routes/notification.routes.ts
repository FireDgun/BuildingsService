import { Router } from 'express';
import * as notificationController from '../controllers/notification.controller.js';

const router = Router();

router.get('/', notificationController.getNotifications);
router.get('/unread-count', notificationController.getUnreadCount);
router.patch('/:id/read', notificationController.markAsRead);
router.patch('/read-all', notificationController.markAllAsRead);

export default router;
