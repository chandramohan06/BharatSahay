import { Router } from 'express';
import * as publicSchemeController from '../controllers/publicScheme.controller';
import {
  submitSchemeFeedback,
  getAdminSchemeFeedback,
} from '../controllers/schemeFeedback.controller';
import { authorizeRoles } from '../middleware/auth';
import { UserRole } from '@bharatsahay/shared';

const router = Router();

router.get('/', publicSchemeController.getPublicSchemes);
router.get('/categories', publicSchemeController.getCategories);
router.get('/states', publicSchemeController.getStates);
router.get('/:id/details', publicSchemeController.getPublicSchemeDetails);
router.get('/:id', publicSchemeController.getPublicSchemeById);

// Citizen feedback submission (authenticated); feedback viewing strictly restricted to ADMIN
router.post('/:id/feedback', submitSchemeFeedback);
router.get('/:id/feedback', authorizeRoles(UserRole.ADMIN), getAdminSchemeFeedback);

export default router;
