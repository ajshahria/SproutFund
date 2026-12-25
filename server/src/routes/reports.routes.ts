import { Router } from 'express';
import { notImplemented } from '../middleware/notImplemented';
import { requireRole } from '../middleware/requireRole';
import { verifyToken } from '../middleware/verifyToken';

const router = Router();

router.post('/', verifyToken, requireRole('supporter', 'creator'), notImplemented);
router.get('/', verifyToken, requireRole('admin'), notImplemented);
router.patch('/:id', verifyToken, requireRole('admin'), notImplemented);

export default router;
