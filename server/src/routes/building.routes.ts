import { Router } from 'express';
import * as buildingController from '../controllers/building.controller.js';
import * as apartmentController from '../controllers/apartment.controller.js';
import { authorize } from '../middleware/role.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { UserRole, createBuildingSchema, updateBuildingSchema, createApartmentSchema } from '@buildings-service/shared';

const router = Router();

router.get('/', buildingController.getBuildings);
router.get('/:id', buildingController.getBuildingById);
router.post('/', authorize(UserRole.MANAGEMENT_COMPANY), validate(createBuildingSchema), buildingController.createBuilding);
router.put('/:id', authorize(UserRole.MANAGEMENT_COMPANY, UserRole.COMMITTEE), validate(updateBuildingSchema), buildingController.updateBuilding);
router.get('/:id/stats', authorize(UserRole.MANAGEMENT_COMPANY, UserRole.COMMITTEE), buildingController.getBuildingStats);

// Nested apartment routes
router.get('/:buildingId/apartments', apartmentController.getApartments);
router.get('/:buildingId/apartments/:id', apartmentController.getApartmentById);
router.post('/:buildingId/apartments', authorize(UserRole.MANAGEMENT_COMPANY, UserRole.COMMITTEE), validate(createApartmentSchema), apartmentController.createApartment);
router.put('/:buildingId/apartments/:id', authorize(UserRole.MANAGEMENT_COMPANY, UserRole.COMMITTEE), apartmentController.updateApartment);

export default router;
