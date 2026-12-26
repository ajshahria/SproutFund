import { Router } from 'express';
import * as controller from '../controllers/report.controller';
import { requireRole } from '../middleware/requireRole';
import { validate } from '../middleware/validate';
import { verifyToken } from '../middleware/verifyToken';
import { createReportSchema, reportStatusSchema } from '../validators/report.validator';

const router = Router();

router.post('/', verifyToken, requireRole('supporter', 'creator'), validate(createReportSchema), controller.postReport);
router.get('/', verifyToken, requireRole('admin'), controller.getReports);
router.patch('/:id', verifyToken, requireRole('admin'), validate(reportStatusSchema), controller.patchReport);

export default router;
