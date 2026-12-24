import { api, unwrap } from './api';
import type { User } from '@/types/api';

export const profileService = {
  update(payload: FormData) {
    return unwrap<User>(api.patch('/profile', payload));
  },
  changePassword(payload: { currentPassword: string; newPassword: string }) {
    return unwrap(api.post('/profile/password', payload));
  },
};
