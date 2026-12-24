import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../../middleware/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/apiResponse';
import { analyzeRoute } from './route.service';

const router = Router();

router.post(
  '/plan',
  validate({
    body: z.object({
      latitude: z.coerce.number().min(-90).max(90),
      longitude: z.coerce.number().min(-180).max(180),
      destLatitude: z.coerce.number().min(-90).max(90),
      destLongitude: z.coerce.number().min(-180).max(180),
    }),
  }),
  asyncHandler(async (req, res) => sendSuccess(res, 200, 'Route analysis completed', await analyzeRoute(req.body)))
);

export default router;
