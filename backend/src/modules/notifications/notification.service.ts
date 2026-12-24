import { Notification } from '../../models/Notification';
import { ApiError } from '../../utils/ApiError';
import { paginationMeta } from '../../utils/apiResponse';

export async function createNotification(input: {
  userId: string;
  type: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  dedupeKey?: string;
}) {
  if (input.dedupeKey) {
    const existing = await Notification.findOne({ userId: input.userId, dedupeKey: input.dedupeKey });
    if (existing) return existing;
  }

  try {
    return await Notification.create(input);
  } catch (error) {
    if ((error as { code?: number }).code === 11000 && input.dedupeKey) {
      return Notification.findOne({ userId: input.userId, dedupeKey: input.dedupeKey });
    }
    throw error;
  }
}

export async function listNotifications(userId: string, query: { page: number; limit: number; unreadOnly?: boolean }) {
  const filter: Record<string, unknown> = { userId };
  if (query.unreadOnly) filter.readAt = { $exists: false };
  const skip = (query.page - 1) * query.limit;
  const [items, total, unread] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(query.limit),
    Notification.countDocuments(filter),
    Notification.countDocuments({ userId, readAt: { $exists: false } }),
  ]);
  return { items, unread, meta: paginationMeta(query.page, query.limit, total) };
}

export async function markNotificationRead(userId: string, id: string) {
  const notification = await Notification.findOneAndUpdate(
    { _id: id, userId },
    { readAt: new Date() },
    { new: true }
  );
  if (!notification) throw new ApiError(404, 'Notification not found');
  return notification;
}

export async function markAllNotificationsRead(userId: string) {
  await Notification.updateMany({ userId, readAt: { $exists: false } }, { readAt: new Date() });
  return { updated: true };
}
