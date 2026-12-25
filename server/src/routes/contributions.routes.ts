import { Router } from 'express';
import * as controller from '../controllers/contribution.controller';
import { notImplemented } from '../middleware/notImplemented';
import { requireRole } from '../middleware/requireRole';
import { validate } from '../middleware/validate';
import { verifyToken } from '../middleware/verifyToken';
import { createContributionSchema } from '../validators/contribution.validator';

const router = Router();

router.post('/', verifyToken, requireRole('supporter'), validate(createContributionSchema), controller.postContribution);
router.get('/mine', verifyToken, requireRole('supporter'), controller.getMyContributions);
router.get('/review', verifyToken, requireRole('creator'), controller.getContributionsToReview);
router.patch('/:id/approve', verifyToken, requireRole('creator'), notImplemented);
router.patch('/:id/reject', verifyToken, requireRole('creator'), notImplemented);

export default router;
