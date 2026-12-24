import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import { authorize } from '../../middleware/rbac';
import { validate } from '../../middleware/validate';
import { UserRole } from '../../types/enums';
import {
  getAdminMap,
  getAdminReport,
  getAdminReports,
  patchReview,
  patchStatus,
  postAssign,
  reanalyze,
} from './admin.controller';
import {
  adminListQuerySchema,
  adminReportIdParamSchema,
  assignReportSchema,
  reviewReportSchema,
  updateStatusSchema,
} from './admin.schema';

const router = Router();

router.use(authenticate, authorize(UserRole.ADMIN));
router.get('/reports', validate({ query: adminListQuerySchema }), getAdminReports);
router.get('/map', getAdminMap);
router.get('/reports/:id', validate({ params: adminReportIdParamSchema }), getAdminReport);
router.patch(
  '/reports/:id/review',
  validate({ params: adminReportIdParamSchema, body: reviewReportSchema }),
  patchReview
);
router.patch(
  '/reports/:id/status',
  validate({ params: adminReportIdParamSchema, body: updateStatusSchema }),
  patchStatus
);
router.post(
  '/reports/:id/assign',
  validate({ params: adminReportIdParamSchema, body: assignReportSchema }),
  postAssign
);
router.post('/reports/:id/reanalyze', validate({ params: adminReportIdParamSchema }), reanalyze);

export default router;
