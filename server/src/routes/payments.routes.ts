import { Router } from 'express';
import * as controller from '../controllers/payment.controller';
import { notImplemented } from '../middleware/notImplemented';
import { requireRole } from '../middleware/requireRole';
import { validate } from '../middleware/validate';
import { verifyToken } from '../middleware/verifyToken';
import { checkoutSchema } from '../validators/payment.validator';

const router = Router();

router.post('/checkout', verifyToken, requireRole('supporter'), validate(checkoutSchema), controller.postCheckout);
router.post('/confirm', verifyToken, requireRole('supporter'), notImplemented);
router.get('/mine', verifyToken, requireRole('supporter'), notImplemented);

export default router;
