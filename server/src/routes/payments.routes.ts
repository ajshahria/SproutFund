import { Router } from 'express';
import * as controller from '../controllers/payment.controller';
import { requireRole } from '../middleware/requireRole';
import { validate } from '../middleware/validate';
import { verifyToken } from '../middleware/verifyToken';
import { checkoutSchema, confirmSchema } from '../validators/payment.validator';

const router = Router();

router.post('/checkout', verifyToken, requireRole('supporter'), validate(checkoutSchema), controller.postCheckout);
router.post('/confirm', verifyToken, requireRole('supporter'), validate(confirmSchema), controller.postConfirm);
router.get('/mine', verifyToken, requireRole('supporter'), controller.getMyPayments);

export default router;
