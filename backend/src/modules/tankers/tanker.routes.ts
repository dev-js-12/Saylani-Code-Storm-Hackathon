import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../../middleware/auth';
import { authorize } from '../../middleware/rbac';
import { upload } from '../../middleware/upload';
import { validate } from '../../middleware/validate';
import { TankerBookingStatus, TankerProviderStatus, TankerVehicleStatus, UserRole } from '../../types/enums';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/apiResponse';
import {
  confirmCitizenDelivery,
  createBooking,
  createVehicle,
  getProviderDashboard,
  getPublicProvider,
  listAdminProviders,
  listCitizenBookings,
  listProviderBookings,
  listProviderVehicles,
  listPublicProviders,
  respondToBooking,
  reviewProvider,
  updateBookingStatus,
  updateProviderProfile,
  updateVehicle,
} from './tanker.service';

const idParam = z.object({ id: z.string().min(1) });

export const publicTankerRouter = Router();
publicTankerRouter.get(
  '/tankers',
  validate({
    query: z.object({
      latitude: z.coerce.number().optional(),
      longitude: z.coerce.number().optional(),
      capacityGallons: z.coerce.number().optional(),
      area: z.string().optional(),
    }),
  }),
  asyncHandler(async (req, res) => sendSuccess(res, 200, 'Tanker providers retrieved', await listPublicProviders(req.query as never)))
);
publicTankerRouter.get(
  '/tankers/:id',
  validate({ params: idParam }),
  asyncHandler(async (req, res) => sendSuccess(res, 200, 'Tanker provider retrieved', await getPublicProvider(req.params.id)))
);

export const tankerRouter = Router();
tankerRouter.use(authenticate, authorize(UserRole.TANKER_PROVIDER));
tankerRouter.get('/dashboard', asyncHandler(async (req, res) => sendSuccess(res, 200, 'Provider dashboard', await getProviderDashboard(req.user!.id))));
tankerRouter.get('/vehicles', asyncHandler(async (req, res) => sendSuccess(res, 200, 'Tankers retrieved', await listProviderVehicles(req.user!.id))));
tankerRouter.post(
  '/vehicles',
  upload.single('image'),
  validate({
    body: z.object({
      registrationNumber: z.string().trim().min(3).max(20),
      capacityGallons: z.coerce.number().int().min(100),
      driverName: z.string().trim().min(2).max(80),
      driverPhone: z.string().trim().min(7).max(20).optional(),
    }),
  }),
  asyncHandler(async (req, res) => sendSuccess(res, 201, 'Tanker added', await createVehicle(req.user!.id, req.body, req.file)))
);
tankerRouter.patch(
  '/vehicles/:id',
  validate({
    params: idParam,
    body: z.object({
      availability: z.nativeEnum(TankerVehicleStatus).optional(),
      driverName: z.string().trim().min(2).max(80).optional(),
      driverPhone: z.string().trim().min(7).max(20).optional(),
    }),
  }),
  asyncHandler(async (req, res) => sendSuccess(res, 200, 'Tanker updated', await updateVehicle(req.user!.id, req.params.id, req.body)))
);
tankerRouter.patch(
  '/profile',
  validate({
    body: z.object({
      serviceAreas: z.array(z.string()).optional(),
      ratePerDelivery: z.coerce.number().min(0).optional(),
      waterSource: z.string().trim().max(240).optional(),
      phone: z.string().trim().min(7).max(20).optional(),
    }),
  }),
  asyncHandler(async (req, res) => sendSuccess(res, 200, 'Profile updated', await updateProviderProfile(req.user!.id, req.body)))
);
tankerRouter.get('/bookings', asyncHandler(async (req, res) => sendSuccess(res, 200, 'Bookings retrieved', await listProviderBookings(req.user!.id))));
tankerRouter.post(
  '/bookings/:id/respond',
  validate({ params: idParam, body: z.object({ action: z.enum(['ACCEPT', 'REJECT']), vehicleId: z.string().optional() }) }),
  asyncHandler(async (req, res) => sendSuccess(res, 200, 'Booking updated', await respondToBooking(req.user!.id, req.params.id, req.body)))
);
tankerRouter.patch(
  '/bookings/:id',
  upload.single('image'),
  validate({ params: idParam, body: z.object({ status: z.nativeEnum(TankerBookingStatus) }) }),
  asyncHandler(async (req, res) => sendSuccess(res, 200, 'Delivery updated', await updateBookingStatus(req.user!.id, req.params.id, req.body, req.file)))
);

export const citizenTankerRouter = Router();
citizenTankerRouter.use(authenticate, authorize(UserRole.CITIZEN));
citizenTankerRouter.get('/bookings', asyncHandler(async (req, res) => sendSuccess(res, 200, 'Bookings retrieved', await listCitizenBookings(req.user!.id))));
citizenTankerRouter.post(
  '/bookings',
  validate({
    body: z.object({
      providerId: z.string().min(1),
      vehicleId: z.string().optional(),
      location: z.string().trim().min(4).max(240),
      latitude: z.coerce.number(),
      longitude: z.coerce.number(),
      capacityGallons: z.coerce.number().int().min(100),
      notes: z.string().trim().max(1000).optional(),
    }),
  }),
  asyncHandler(async (req, res) => sendSuccess(res, 201, 'Booking requested', await createBooking(req.user!.id, req.body)))
);
citizenTankerRouter.post(
  '/bookings/:id/confirm',
  validate({
    params: idParam,
    body: z.object({ rating: z.coerce.number().min(1).max(5).optional(), complaint: z.string().trim().max(1000).optional() }),
  }),
  asyncHandler(async (req, res) => sendSuccess(res, 200, 'Delivery confirmed', await confirmCitizenDelivery(req.user!.id, req.params.id, req.body)))
);

export const adminTankerRouter = Router();
adminTankerRouter.use(authenticate, authorize(UserRole.ADMIN));
adminTankerRouter.get(
  '/tankers',
  validate({
    query: z.object({
      status: z.nativeEnum(TankerProviderStatus).optional(),
      page: z.coerce.number().int().positive().default(1),
      limit: z.coerce.number().int().positive().max(50).default(20),
    }),
  }),
  asyncHandler(async (req, res) => {
    const result = await listAdminProviders(req.query as never);
    return sendSuccess(res, 200, 'Providers retrieved', result.items, result.meta);
  })
);
adminTankerRouter.patch(
  '/tankers/:id/review',
  validate({ params: idParam, body: z.object({ status: z.nativeEnum(TankerProviderStatus), notes: z.string().max(1000).optional() }) }),
  asyncHandler(async (req, res) => sendSuccess(res, 200, 'Provider reviewed', await reviewProvider(req.params.id, req.body)))
);
