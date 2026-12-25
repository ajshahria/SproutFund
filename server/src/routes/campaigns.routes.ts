import { Router } from 'express';
import { notImplemented } from '../middleware/notImplemented';
import { requireRole } from '../middleware/requireRole';
import { verifyToken } from '../middleware/verifyToken';

const router = Router();

router.get('/', notImplemented);
router.post('/', verifyToken, requireRole('creator'), notImplemented);
// Named routes stay before /:id, or Express treats them as an ID
router.get('/top', notImplemented);
router.get('/mine', verifyToken, requireRole('creator'), notImplemented);
router.get('/all', verifyToken, requireRole('admin'), notImplemented);
router.get('/:id', notImplemented);
router.patch('/:id', verifyToken, requireRole('creator'), notImplemented);
router.patch('/:id/status', verifyToken, requireRole('admin'), notImplemented);
router.delete('/:id', verifyToken, requireRole('creator', 'admin'), notImplemented);

export default router;
