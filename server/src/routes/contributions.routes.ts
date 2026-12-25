import { Router } from 'express';
import { notImplemented } from '../middleware/notImplemented';
import { requireRole } from '../middleware/requireRole';
import { verifyToken } from '../middleware/verifyToken';

const router = Router();

router.post('/', verifyToken, requireRole('supporter'), notImplemented);
router.get('/mine', verifyToken, requireRole('supporter'), notImplemented);
router.get('/review', verifyToken, requireRole('creator'), notImplemented);
router.patch('/:id/approve', verifyToken, requireRole('creator'), notImplemented);
router.patch('/:id/reject', verifyToken, requireRole('creator'), notImplemented);

export default router;
