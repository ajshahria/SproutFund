import { Router } from 'express';
import * as controller from '../controllers/notification.controller';
import { verifyToken } from '../middleware/verifyToken';

const router = Router();

router.get('/', verifyToken, controller.getNotifications);
router.patch('/read', verifyToken, controller.patchNotificationsRead);

export default router;
