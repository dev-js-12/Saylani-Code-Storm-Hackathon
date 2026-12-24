import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import { authorize } from '../../middleware/rbac';
import { validate } from '../../middleware/validate';
import { UserRole } from '../../types/enums';
import { createStaff, getFieldWorkers, getUsers } from './user.controller';
import { createStaffSchema, listUsersQuerySchema } from './user.schema';

const router = Router();

router.use(authenticate, authorize(UserRole.ADMIN));
router.post('/', validate({ body: createStaffSchema }), createStaff);
router.get('/', validate({ query: listUsersQuerySchema }), getUsers);
router.get('/field-workers', getFieldWorkers);

export default router;
