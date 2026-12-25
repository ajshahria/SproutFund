import { Router } from 'express';
import { notImplemented } from '../middleware/notImplemented';
import { requireRole } from '../middleware/requireRole';
import { verifyToken } from '../middleware/verifyToken';

const router = Router();

router.post('/checkout', verifyToken, requireRole('supporter'), notImplemented);
router.post('/confirm', verifyToken, requireRole('supporter'), notImplemented);
router.get('/mine', verifyToken, requireRole('supporter'), notImplemented);

export default router;
