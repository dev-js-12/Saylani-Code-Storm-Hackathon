'use client';

import { RoleGuard } from '@/components/auth/role-guard';
import { AppShell } from '@/components/layout/app-shell';

export default function FieldWorkerLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard role="FIELD_WORKER">
      <AppShell role="FIELD_WORKER">{children}</AppShell>
    </RoleGuard>
  );
}
