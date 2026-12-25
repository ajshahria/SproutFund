import { Router } from 'express';
import { notImplemented } from '../middleware/notImplemented';

const router = Router();

router.post('/session', notImplemented);

export default router;
