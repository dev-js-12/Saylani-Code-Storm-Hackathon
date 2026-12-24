import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../../middleware/auth';
import { authorize } from '../../middleware/rbac';
import { validate } from '../../middleware/validate';
import { UserRole } from '../../types/enums';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/apiResponse';
import { ApiError } from '../../utils/ApiError';
import { getWeatherPreference, maybeCreateRainAlert, updateWeatherPreference } from './weather-preference.service';

const router = Router();
router.use(authenticate, authorize(UserRole.CITIZEN));

const preferenceSchema = z.object({
  alertsEnabled: z.coerce.boolean().optional(),
  locationEnabled: z.coerce.boolean().optional(),
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
  areaLabel: z.string().trim().max(120).optional(),
});

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const preference = await getWeatherPreference(req.user!.id);
    return sendSuccess(res, 200, 'Weather preferences', preference);
  })
);

router.put(
  '/',
  validate({ body: preferenceSchema }),
  asyncHandler(async (req, res) => {
    const preference = await updateWeatherPreference(req.user!.id, req.body);
    return sendSuccess(res, 200, 'Weather preferences updated', preference);
  })
);

router.post(
  '/test-alert',
  asyncHandler(async (req, res) => {
    const preference = await getWeatherPreference(req.user!.id);
    if (!preference.alertsEnabled || !preference.locationEnabled || preference.latitude == null || preference.longitude == null) {
      throw new ApiError(400, 'Enable rain alerts and save a preferred location first');
    }
    const result = await maybeCreateRainAlert(
      req.user!.id,
      preference.latitude,
      preference.longitude,
      preference.areaLabel
    );
    return sendSuccess(res, 200, 'Rain alert check completed', result);
  })
);

export default router;
