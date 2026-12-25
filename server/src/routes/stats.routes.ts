import { Router } from 'express';
import { notImplemented } from '../middleware/notImplemented';
import { verifyToken } from '../middleware/verifyToken';

const router = Router();

router.get('/public', notImplemented);
router.get('/dashboard', verifyToken, notImplemented);

export default router;
