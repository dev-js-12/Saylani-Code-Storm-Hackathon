'use client';

import { RoleGuard } from '@/components/auth/role-guard';
import { AppShell } from '@/components/layout/app-shell';

export default function BusinessLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard role="BUSINESS">
      <AppShell role="BUSINESS">{children}</AppShell>
    </RoleGuard>
  );
}
