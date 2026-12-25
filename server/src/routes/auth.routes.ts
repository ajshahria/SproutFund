import { Router } from 'express';
import { postSession } from '../controllers/auth.controller';
import { validate } from '../middleware/validate';
import { sessionSchema } from '../validators/auth.validator';

const router = Router();

router.post('/session', validate(sessionSchema), postSession);

export default router;
