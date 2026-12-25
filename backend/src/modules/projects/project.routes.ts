import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import { authorize } from '../../middleware/rbac';
import { upload } from '../../middleware/upload';
import { validate } from '../../middleware/validate';
import { UserRole } from '../../types/enums';
import {
  confirmSponsorshipReceipt,
  createNgoProject,
  createSponsorship,
  getBusinessDashboard,
  getPublicProject,
  listAdminProjects,
  listAdminSponsorships,
  listBusinessSponsorships,
  listExploreProjects,
  listNgoProjects,
  listNgoSponsorships,
  listPublicProjects,
  respondToSponsorship,
  reviewProject,
  reviewSponsorshipEvidence,
  submitNgoProject,
  updateBusinessProfile,
  updateNgoProject,
} from './project.service';
import {
  adminProjectQuerySchema,
  businessProfileSchema,
  idParamSchema,
  projectCreateSchema,
  projectQuerySchema,
  projectReviewSchema,
  projectUpdateSchema,
  sponsorshipCreateSchema,
  sponsorshipQuerySchema,
  sponsorshipReceiptSchema,
  sponsorshipRespondSchema,
  sponsorshipReviewSchema,
} from './project.schema';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/apiResponse';

export const publicProjectRouter = Router();
publicProjectRouter.get(
  '/projects',
  validate({ query: projectQuerySchema }),
  asyncHandler(async (req, res) => {
    const result = await listPublicProjects(req.query as never);
    return sendSuccess(res, 200, 'Projects retrieved', result.items, result.meta);
  })
);
publicProjectRouter.get(
  '/projects/:id',
  validate({ params: idParamSchema }),
  asyncHandler(async (req, res) => sendSuccess(res, 200, 'Project retrieved', await getPublicProject(req.params.id)))
);

export const ngoProjectRouter = Router();
ngoProjectRouter.use(authenticate, authorize(UserRole.NGO));
ngoProjectRouter.get('/projects', asyncHandler(async (req, res) => sendSuccess(res, 200, 'NGO projects', await listNgoProjects(req.user!.id))));
ngoProjectRouter.post(
  '/projects',
  upload.single('image'),
  validate({ body: projectCreateSchema }),
  asyncHandler(async (req, res) => sendSuccess(res, 201, 'Project created', await createNgoProject(req.user!.id, req.body, req.file)))
);
ngoProjectRouter.patch(
  '/projects/:id',
  upload.single('image'),
  validate({ params: idParamSchema, body: projectUpdateSchema }),
  asyncHandler(async (req, res) => sendSuccess(res, 200, 'Project updated', await updateNgoProject(req.user!.id, req.params.id, req.body, req.file)))
);
ngoProjectRouter.post(
  '/projects/:id/submit',
  validate({ params: idParamSchema }),
  asyncHandler(async (req, res) => sendSuccess(res, 200, 'Project submitted for review', await submitNgoProject(req.user!.id, req.params.id)))
);
ngoProjectRouter.get('/sponsorships', asyncHandler(async (req, res) => sendSuccess(res, 200, 'Sponsorships', await listNgoSponsorships(req.user!.id))));
ngoProjectRouter.post(
  '/sponsorships/:id/respond',
  validate({ params: idParamSchema, body: sponsorshipRespondSchema }),
  asyncHandler(async (req, res) => sendSuccess(res, 200, 'Sponsorship updated', await respondToSponsorship(req.user!.id, req.params.id, req.body)))
);
ngoProjectRouter.post(
  '/sponsorships/:id/receipt',
  upload.single('image'),
  validate({ params: idParamSchema, body: sponsorshipReceiptSchema }),
  asyncHandler(async (req, res) =>
    sendSuccess(res, 200, 'Receipt submitted for review', await confirmSponsorshipReceipt(req.user!.id, req.params.id, req.body, req.file))
  )
);

export const businessRouter = Router();
businessRouter.use(authenticate, authorize(UserRole.BUSINESS));
businessRouter.get('/dashboard', asyncHandler(async (req, res) => sendSuccess(res, 200, 'Business dashboard', await getBusinessDashboard(req.user!.id))));
businessRouter.get(
  '/projects',
  validate({ query: projectQuerySchema }),
  asyncHandler(async (req, res) => {
    const result = await listExploreProjects(req.user!.id, req.query as never);
    return sendSuccess(res, 200, 'Projects retrieved', result.items, result.meta);
  })
);
businessRouter.get(
  '/projects/:id',
  validate({ params: idParamSchema }),
  asyncHandler(async (req, res) => {
    await listExploreProjects(req.user!.id, { page: 1, limit: 1 });
    return sendSuccess(res, 200, 'Project retrieved', await getPublicProject(req.params.id));
  })
);
businessRouter.get('/sponsorships', asyncHandler(async (req, res) => sendSuccess(res, 200, 'Sponsorships', await listBusinessSponsorships(req.user!.id))));
businessRouter.post(
  '/sponsorships',
  validate({ body: sponsorshipCreateSchema }),
  asyncHandler(async (req, res) => sendSuccess(res, 201, 'Sponsorship recorded', await createSponsorship(req.user!.id, req.body)))
);
businessRouter.patch(
  '/profile',
  upload.single('logo'),
  validate({ body: businessProfileSchema }),
  asyncHandler(async (req, res) => sendSuccess(res, 200, 'Business profile updated', await updateBusinessProfile(req.user!.id, req.body, req.file)))
);

export const adminProjectRouter = Router();
adminProjectRouter.use(authenticate, authorize(UserRole.ADMIN));
adminProjectRouter.get(
  '/projects',
  validate({ query: adminProjectQuerySchema }),
  asyncHandler(async (req, res) => {
    const result = await listAdminProjects(req.query as never);
    return sendSuccess(res, 200, 'Projects retrieved', result.items, result.meta);
  })
);
adminProjectRouter.patch(
  '/projects/:id/review',
  validate({ params: idParamSchema, body: projectReviewSchema }),
  asyncHandler(async (req, res) => sendSuccess(res, 200, 'Project reviewed', await reviewProject(req.user!.id, req.params.id, req.body)))
);
adminProjectRouter.get(
  '/sponsorships',
  validate({ query: sponsorshipQuerySchema }),
  asyncHandler(async (req, res) => {
    const result = await listAdminSponsorships(req.query as never);
    return sendSuccess(res, 200, 'Sponsorships retrieved', result.items, result.meta);
  })
);
adminProjectRouter.patch(
  '/sponsorships/:id/review',
  validate({ params: idParamSchema, body: sponsorshipReviewSchema }),
  asyncHandler(async (req, res) => sendSuccess(res, 200, 'Sponsorship evidence reviewed', await reviewSponsorshipEvidence(req.user!.id, req.params.id, req.body)))
);
