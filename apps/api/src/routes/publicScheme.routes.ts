import { Router } from 'express';
import * as publicSchemeController from '../controllers/publicScheme.controller';

const router = Router();

router.get('/', publicSchemeController.getPublicSchemes);
router.get('/categories', publicSchemeController.getCategories);
router.get('/states', publicSchemeController.getStates);
router.get('/:id', publicSchemeController.getPublicSchemeById);

export default router;
