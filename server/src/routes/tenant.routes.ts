import { Router } from 'express';
import * as tenantController from '../controllers/tenant.controller.js';

const router = Router();

router.post('/', tenantController.createTenant);
router.get('/', tenantController.getTenants);
router.get('/:id', tenantController.getTenantById);
router.put('/:id', tenantController.updateTenant);

export default router;
