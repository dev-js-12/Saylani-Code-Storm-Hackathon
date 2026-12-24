import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import { authorize } from '../../middleware/rbac';
import { validate } from '../../middleware/validate';
import { UserRole } from '../../types/enums';
import {
  getAdminNgoById,
  getAdminNgos,
  getInvitations,
  patchActivityReview,
  patchAdminNgo,
  patchDonationReview,
  postInvitation,
  postRevokeInvitation,
  postShareReport,
} from './ngo.controller';
import {
  idParamSchema,
  invitationQuerySchema,
  invitationSchema,
  ngoListQuerySchema,
  reviewActivitySchema,
  reviewDonationSchema,
  reviewNgoSchema,
  shareReportSchema,
} from './ngo.schema';

const router = Router();
router.use(authenticate, authorize(UserRole.ADMIN));
router.post('/invitations', validate({ body: invitationSchema }), postInvitation);
router.get('/invitations', validate({ query: invitationQuerySchema }), getInvitations);
router.post('/invitations/:id/revoke', validate({ params: idParamSchema }), postRevokeInvitation);
router.get('/', validate({ query: ngoListQuerySchema }), getAdminNgos);
router.get('/:id', validate({ params: idParamSchema }), getAdminNgoById);
router.patch('/:id/review', validate({ params: idParamSchema, body: reviewNgoSchema }), patchAdminNgo);
router.patch('/:id/donation', validate({ params: idParamSchema, body: reviewDonationSchema }), patchDonationReview);
router.post('/reports/:id/share', validate({ params: idParamSchema, body: shareReportSchema }), postShareReport);
router.patch('/activities/:id/review', validate({ params: idParamSchema, body: reviewActivitySchema }), patchActivityReview);

export default router;
