import { Router } from 'express';
import * as controller from '../controllers/user.controller';
import { requireRole } from '../middleware/requireRole';
import { validate } from '../middleware/validate';
import { verifyToken } from '../middleware/verifyToken';
import { userRoleSchema, userStatusSchema } from '../validators/user.validator';

const router = Router();

router.get('/me', verifyToken, controller.getMe);
router.get('/', verifyToken, requireRole('admin'), controller.getUsers);
router.patch('/:id/role', verifyToken, requireRole('admin'), validate(userRoleSchema), controller.patchUserRole);
router.patch('/:id/status', verifyToken, requireRole('admin'), validate(userStatusSchema), controller.patchUserStatus);
router.delete('/:id', verifyToken, requireRole('admin'), controller.deleteUser);

export default router;
