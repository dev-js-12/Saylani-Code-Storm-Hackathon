import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import { weatherLimiter } from '../../middleware/rateLimit';
import { validate } from '../../middleware/validate';
import { getForecast } from './weather.controller';
import { forecastQuerySchema } from './weather.schema';

const router = Router();

router.get('/forecast', weatherLimiter, authenticate, validate({ query: forecastQuerySchema }), getForecast);

export default router;
