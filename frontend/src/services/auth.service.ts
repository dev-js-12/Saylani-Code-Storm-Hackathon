import { api, unwrap } from './api';
import type { AuthPayload, User } from '@/types/api';

export const authService = {
  register(payload: { name: string; email: string; password: string; phone?: string }) {
    return unwrap<AuthPayload>(api.post('/auth/register', payload));
  },
  registerBusiness(payload: FormData) {
    return unwrap<AuthPayload>(api.post('/auth/register-business', payload));
  },
  registerTanker(payload: FormData) {
    return unwrap<AuthPayload>(api.post('/auth/register-tanker', payload));
  },
  login(payload: { email: string; password: string }) {
    return unwrap<AuthPayload>(api.post('/auth/login', payload));
  },
  me() {
    return unwrap<User>(api.get('/auth/me'));
  },
};
