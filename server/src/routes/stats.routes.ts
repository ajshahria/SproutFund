import { Router } from 'express';
import * as controller from '../controllers/stats.controller';
import { verifyToken } from '../middleware/verifyToken';

const router = Router();

router.get('/public', controller.getPublicStats);
router.get('/dashboard', verifyToken, controller.getDashboardStats);

export default router;
