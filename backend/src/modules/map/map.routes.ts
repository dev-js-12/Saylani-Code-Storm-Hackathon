import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { getNearby, getPublic } from '../reports/report.controller';
import { nearbyQuerySchema, publicReportsQuerySchema } from '../reports/report.schema';

const router = Router();

router.get('/public', validate({ query: publicReportsQuerySchema }), getPublic);
router.get('/nearby', authenticate, validate({ query: nearbyQuerySchema }), getNearby);

export default router;
