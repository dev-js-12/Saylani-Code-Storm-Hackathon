'use client';

import { RoleGuard } from '@/components/auth/role-guard';
import { AppShell } from '@/components/layout/app-shell';

export default function CitizenLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard role="CITIZEN">
      <AppShell role="CITIZEN">{children}</AppShell>
    </RoleGuard>
  );
}
