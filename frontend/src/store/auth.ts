'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { ROLE_KEY, TOKEN_KEY } from '@/lib/constants';
import { authService } from '@/services/auth.service';
import type { User } from '@/types/api';

interface AuthState {
  user: User | null;
  token: string | null;
  hydrated: boolean;
  setSession: (user: User, token: string) => void;
  logout: () => void;
  refreshMe: () => Promise<void>;
  setHydrated: (value: boolean) => void;
}

function writeCookies(token: string | null, role?: string | null) {
  if (typeof document === 'undefined') return;
  if (!token) {
    document.cookie = `${TOKEN_KEY}=; path=/; max-age=0`;
    document.cookie = `${ROLE_KEY}=; path=/; max-age=0`;
    return;
  }
  document.cookie = `${TOKEN_KEY}=${token}; path=/; max-age=${60 * 60 * 24 * 7}; samesite=lax`;
  if (role) {
    document.cookie = `${ROLE_KEY}=${role}; path=/; max-age=${60 * 60 * 24 * 7}; samesite=lax`;
  }
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      hydrated: false,
      setSession: (user, token) => {
        localStorage.setItem(TOKEN_KEY, token);
        localStorage.setItem(ROLE_KEY, user.role);
        writeCookies(token, user.role);
        set({ user, token });
      },
      logout: () => {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(ROLE_KEY);
        writeCookies(null);
        set({ user: null, token: null });
      },
      refreshMe: async () => {
        const token = get().token || localStorage.getItem(TOKEN_KEY);
        if (!token) {
          set({ user: null, token: null });
          return;
        }
        const user = await authService.me();
        writeCookies(token, user.role);
        set({ user, token });
      },
      setHydrated: (value) => set({ hydrated: value }),
    }),
    {
      name: 'waterwatch-auth',
      partialize: (state) => ({ user: state.user, token: state.token }),
      onRehydrateStorage: () => (state) => {
        if (state?.token) {
          localStorage.setItem(TOKEN_KEY, state.token);
          if (state.user?.role) localStorage.setItem(ROLE_KEY, state.user.role);
          writeCookies(state.token, state.user?.role);
        }
        state?.setHydrated(true);
      },
    }
  )
);
