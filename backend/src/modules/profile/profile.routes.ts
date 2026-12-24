import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../../middleware/auth';
import { upload } from '../../middleware/upload';
import { validate } from '../../middleware/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/apiResponse';
import { changePassword, updateProfile } from './profile.service';

const router = Router();
router.use(authenticate);

const profileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: z.union([z.string().trim().min(7).max(20), z.literal('')]).optional(),
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z
    .string()
    .min(8)
    .max(72)
    .regex(/[A-Z]/)
    .regex(/[a-z]/)
    .regex(/[0-9]/),
});

router.patch(
  '/',
  upload.single('avatar'),
  validate({ body: profileSchema }),
  asyncHandler(async (req, res) => {
    const user = await updateProfile(req.user!.id, req.body, req.file);
    return sendSuccess(res, 200, 'Profile updated', user);
  })
);

router.post(
  '/password',
  validate({ body: passwordSchema }),
  asyncHandler(async (req, res) => {
    const result = await changePassword(req.user!.id, req.body);
    return sendSuccess(res, 200, 'Password updated', result);
  })
);

export default router;
