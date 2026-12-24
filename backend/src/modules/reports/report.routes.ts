import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import { authorize } from '../../middleware/rbac';
import { reportLimiter, weatherLimiter } from '../../middleware/rateLimit';
import { upload } from '../../middleware/upload';
import { validate } from '../../middleware/validate';
import { getForecast } from '../weather/weather.controller';
import { forecastQuerySchema } from '../weather/weather.schema';
import { UserRole } from '../../types/enums';
import {
  addInformation,
  createReport,
  getAnalysis,
  getById,
  getMine,
  getNearby,
  getPublic,
  getPublicStats,
  getWeatherForReport,
} from './report.controller';
import {
  citizenInfoSchema,
  createReportSchema,
  listMineQuerySchema,
  nearbyQuerySchema,
  publicReportsQuerySchema,
  reportIdParamSchema,
} from './report.schema';

const publicRouter = Router();
publicRouter.get('/reports', validate({ query: publicReportsQuerySchema }), getPublic);
publicRouter.get('/stats', getPublicStats);
publicRouter.get('/weather', weatherLimiter, validate({ query: forecastQuerySchema }), getForecast);

const router = Router();

router.get('/public', validate({ query: publicReportsQuerySchema }), getPublic);

router.use(authenticate);

router.post(
  '/',
  authorize(UserRole.CITIZEN),
  reportLimiter,
  upload.single('image'),
  validate({ body: createReportSchema }),
  createReport
);
router.get('/mine', authorize(UserRole.CITIZEN), validate({ query: listMineQuerySchema }), getMine);
router.get('/nearby', validate({ query: nearbyQuerySchema }), getNearby);
router.get('/:id/analysis', validate({ params: reportIdParamSchema }), getAnalysis);
router.get('/:id/weather', validate({ params: reportIdParamSchema }), getWeatherForReport);
router.post(
  '/:id/information',
  authorize(UserRole.CITIZEN),
  upload.single('image'),
  validate({ params: reportIdParamSchema, body: citizenInfoSchema }),
  addInformation
);
router.get('/:id', validate({ params: reportIdParamSchema }), getById);

export { publicRouter };
export default router;
