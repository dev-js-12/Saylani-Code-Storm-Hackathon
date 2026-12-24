import { Router } from 'express';
import { z } from 'zod';
import { essentialsLimiter } from '../../middleware/rateLimit';
import { validate } from '../../middleware/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/apiResponse';
import { findNearbyEssentials } from './essentials.service';

const querySchema = z.object({
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  radiusMeters: z.coerce.number().int().positive().max(8000).default(3000),
  category: z.enum(['ALL', 'HARDWARE', 'CLOTHING', 'FOOTWEAR', 'BAGS', 'OUTDOOR', 'GENERAL']).optional(),
  query: z.string().trim().max(80).optional(),
});

const router = Router();
router.get(
  '/',
  essentialsLimiter,
  validate({ query: querySchema }),
  asyncHandler(async (req, res) => {
    const items = await findNearbyEssentials(req.query as never);
    return sendSuccess(res, 200, 'Nearby rain essentials from OpenStreetMap', items);
  })
);

export default router;
