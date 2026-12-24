'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LoadingState } from '@/components/shared/states';
import { ROLE_HOME } from '@/lib/constants';
import { useAuthStore } from '@/store/auth';
import type { UserRole } from '@/types/api';

export function RoleGuard({ role, children }: { role: UserRole; children: React.ReactNode }) {
  const router = useRouter();
  const { user, token, hydrated, refreshMe } = useAuthStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    if (!token) {
      router.replace('/login');
      return;
    }
    refreshMe().catch(() => {
      router.replace('/login');
    });
  }, [hydrated, token, refreshMe, router]);

  useEffect(() => {
    if (!hydrated || !user) return;
    if (user.role !== role) {
      router.replace(ROLE_HOME[user.role]);
    }
  }, [hydrated, user, role, router]);

  if (!mounted || !hydrated || !token || !user || user.role !== role) {
    return <LoadingState label="Checking access…" />;
  }

  return <>{children}</>;
}
