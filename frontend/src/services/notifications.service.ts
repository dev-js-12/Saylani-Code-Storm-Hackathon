import { api, unwrap } from './api';

export interface AppNotification {
  _id?: string;
  id?: string;
  type: string;
  title: string;
  body: string;
  readAt?: string;
  createdAt: string;
  data?: Record<string, unknown>;
}

export const notificationsService = {
  list() {
    return unwrap<{ items: AppNotification[]; unread: number }>(api.get('/notifications'));
  },
  markRead(id: string) {
    return unwrap(api.patch(`/notifications/${id}/read`));
  },
  markAllRead() {
    return unwrap(api.post('/notifications/read-all'));
  },
};
