import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import { authorize } from '../../middleware/rbac';
import { upload } from '../../middleware/upload';
import { validate } from '../../middleware/validate';
import { UserRole } from '../../types/enums';
import {
  getActivities,
  getAssignedReports,
  getAvailableReports,
  getDashboard,
  getDonation,
  getInvitationPreview,
  getOrganization,
  getPublicDirectory,
  getPublicProfile,
  getSharedReport,
  patchActivity,
  patchOrganization,
  patchParticipation,
  postActivity,
  postNgoRegister,
  postRespond,
  putDonation,
} from './ngo.controller';
import {
  activityCreateSchema,
  activityUpdateSchema,
  donationSchema,
  idParamSchema,
  organizationSchema,
  participationUpdateSchema,
  publicNgoQuerySchema,
  registerNgoSchema,
  reportIdParamSchema,
  respondSchema,
  slugParamSchema,
  tokenParamSchema,
} from './ngo.schema';

export const publicNgoRouter = Router();
publicNgoRouter.get('/ngos', validate({ query: publicNgoQuerySchema }), getPublicDirectory);
publicNgoRouter.get('/ngos/:slug', validate({ params: slugParamSchema }), getPublicProfile);
publicNgoRouter.get('/ngo-invitations/:token', validate({ params: tokenParamSchema }), getInvitationPreview);
publicNgoRouter.post(
  '/ngo-invitations/:token/register',
  upload.single('logo'),
  validate({ params: tokenParamSchema, body: registerNgoSchema }),
  postNgoRegister
);

const router = Router();
router.use(authenticate, authorize(UserRole.NGO));
router.get('/dashboard', getDashboard);
router.get('/available-reports', getAvailableReports);
router.get('/assigned-reports', getAssignedReports);
router.get('/reports/:id', validate({ params: reportIdParamSchema }), getSharedReport);
router.post('/reports/:id/respond', validate({ params: reportIdParamSchema, body: respondSchema }), postRespond);
router.patch(
  '/reports/:id/participation',
  validate({ params: reportIdParamSchema, body: participationUpdateSchema }),
  patchParticipation
);
router.get('/organization', getOrganization);
router.patch('/organization', upload.single('logo'), validate({ body: organizationSchema }), patchOrganization);
router.get('/donation', getDonation);
router.put('/donation', validate({ body: donationSchema }), putDonation);
router.get('/activities', getActivities);
router.post('/activities', validate({ body: activityCreateSchema }), postActivity);
router.patch(
  '/activities/:id',
  upload.single('image'),
  validate({ params: idParamSchema, body: activityUpdateSchema }),
  patchActivity
);

export default router;
