import { Router } from 'express';
import { notImplemented } from '../middleware/notImplemented';
import { requireRole } from '../middleware/requireRole';
import { verifyToken } from '../middleware/verifyToken';

const router = Router();

router.get('/me', verifyToken, notImplemented);
router.get('/', verifyToken, requireRole('admin'), notImplemented);
router.patch('/:id/role', verifyToken, requireRole('admin'), notImplemented);
router.patch('/:id/status', verifyToken, requireRole('admin'), notImplemented);
router.delete('/:id', verifyToken, requireRole('admin'), notImplemented);

export default router;
