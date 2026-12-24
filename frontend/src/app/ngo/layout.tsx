'use client';

import { usePathname } from 'next/navigation';
import { RoleGuard } from '@/components/auth/role-guard';
import { AppShell } from '@/components/layout/app-shell';

export default function NgoLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname.startsWith('/ngo/register')) {
    return <>{children}</>;
  }
  return (
    <RoleGuard role="NGO">
      <AppShell role="NGO">{children}</AppShell>
    </RoleGuard>
  );
}
