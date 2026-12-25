import { Router } from 'express';
import { notImplemented } from '../middleware/notImplemented';
import { requireRole } from '../middleware/requireRole';
import { verifyToken } from '../middleware/verifyToken';

const router = Router();

router.post('/', verifyToken, requireRole('creator'), notImplemented);
router.get('/mine', verifyToken, requireRole('creator'), notImplemented);
router.get('/pending', verifyToken, requireRole('admin'), notImplemented);
router.patch('/:id/approve', verifyToken, requireRole('admin'), notImplemented);

export default router;
