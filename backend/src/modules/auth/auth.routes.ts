import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import { authLimiter } from '../../middleware/rateLimit';
import { validate } from '../../middleware/validate';
import { upload } from '../../middleware/upload';
import { login, me, register, registerBusinessAccount, registerTankerAccount } from './auth.controller';
import { loginSchema, registerBusinessSchema, registerSchema, registerTankerSchema } from './auth.schema';

const router = Router();

router.post('/register', authLimiter, validate({ body: registerSchema }), register);
router.post('/register-business', authLimiter, upload.single('logo'), validate({ body: registerBusinessSchema }), registerBusinessAccount);
router.post(
  '/register-tanker',
  authLimiter,
  upload.fields([
    { name: 'vehicle', maxCount: 1 },
    { name: 'document', maxCount: 1 },
  ]),
  validate({ body: registerTankerSchema }),
  registerTankerAccount
);
router.post('/login', authLimiter, validate({ body: loginSchema }), login);
router.get('/me', authenticate, me);

export default router;
