import { Router } from 'express';
import * as authController from '../controllers/auth.controller.js';
import { validate } from '../middleware/validate.middleware.js';
import { authMiddleware } from '../middleware/auth.middleware.js';
import { tenantMiddleware } from '../middleware/tenant.middleware.js';
import { authRateLimiter } from '../middleware/rateLimiter.middleware.js';
import { loginSchema } from '@buildings-service/shared';

const router = Router();

router.post('/register', authRateLimiter, authController.register);
router.post('/register-company', authRateLimiter, authController.registerCompany);
router.post('/login', authRateLimiter, validate(loginSchema), authController.login);
router.post('/refresh-token', authController.refreshToken);
router.post('/logout', authMiddleware, tenantMiddleware, authController.logout);

export default router;
