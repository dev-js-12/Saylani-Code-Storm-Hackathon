import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/apiResponse';
import { listNotifications, markAllNotificationsRead, markNotificationRead } from './notification.service';

const router = Router();
router.use(authenticate);

const listQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(50).default(20),
  unreadOnly: z.coerce.boolean().optional(),
});

const idParamSchema = z.object({ id: z.string().min(1) });

router.get(
  '/',
  validate({ query: listQuerySchema }),
  asyncHandler(async (req, res) => {
    const result = await listNotifications(req.user!.id, req.query as never);
    return sendSuccess(res, 200, 'Notifications retrieved', { items: result.items, unread: result.unread }, result.meta);
  })
);

router.patch(
  '/:id/read',
  validate({ params: idParamSchema }),
  asyncHandler(async (req, res) => {
    const item = await markNotificationRead(req.user!.id, req.params.id);
    return sendSuccess(res, 200, 'Notification marked as read', item);
  })
);

router.post(
  '/read-all',
  asyncHandler(async (req, res) => {
    const result = await markAllNotificationsRead(req.user!.id);
    return sendSuccess(res, 200, 'Notifications marked as read', result);
  })
);

export default router;
