import { Router } from 'express';
import { notImplemented } from '../middleware/notImplemented';
import { verifyToken } from '../middleware/verifyToken';

const router = Router();

router.get('/', verifyToken, notImplemented);
router.patch('/read', verifyToken, notImplemented);

export default router;
