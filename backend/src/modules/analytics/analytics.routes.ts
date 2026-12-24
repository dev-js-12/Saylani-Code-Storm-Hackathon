import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import { authorize } from '../../middleware/rbac';
import { UserRole } from '../../types/enums';
import { getSummary } from './analytics.controller';

const router = Router();

router.get('/summary', authenticate, authorize(UserRole.ADMIN), getSummary);

export default router;
