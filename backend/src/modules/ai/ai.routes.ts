import { Router } from 'express';
import { authenticate, optionalAuthenticate } from '../../middleware/auth';
import { chatLimiter } from '../../middleware/rateLimit';
import { validate } from '../../middleware/validate';
import { getAnalysis } from '../reports/report.controller';
import { reportIdParamSchema } from '../reports/report.schema';
import { postChat } from './ai.controller';
import { chatSchema } from './ai.schema';

const router = Router();

router.post('/chat', chatLimiter, optionalAuthenticate, validate({ body: chatSchema }), postChat);
router.get('/reports/:id', authenticate, validate({ params: reportIdParamSchema }), getAnalysis);

export default router;
