import { Router } from 'express';
import * as controller from '../controllers/withdrawal.controller';
import { notImplemented } from '../middleware/notImplemented';
import { requireRole } from '../middleware/requireRole';
import { validate } from '../middleware/validate';
import { verifyToken } from '../middleware/verifyToken';
import { createWithdrawalSchema } from '../validators/withdrawal.validator';

const router = Router();

router.post('/', verifyToken, requireRole('creator'), validate(createWithdrawalSchema), controller.postWithdrawal);
router.get('/mine', verifyToken, requireRole('creator'), controller.getMyWithdrawals);
router.get('/pending', verifyToken, requireRole('admin'), controller.getPendingWithdrawals);
router.patch('/:id/approve', verifyToken, requireRole('admin'), notImplemented);

export default router;
