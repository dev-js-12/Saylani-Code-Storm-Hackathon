'use client';

import { RoleGuard } from '@/components/auth/role-guard';
import { AppShell } from '@/components/layout/app-shell';

export default function TankerLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard role="TANKER_PROVIDER">
      <AppShell role="TANKER_PROVIDER">{children}</AppShell>
    </RoleGuard>
  );
}
