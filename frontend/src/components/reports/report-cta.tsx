'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { REPORT_FORM_PATH, ROLE_HOME } from '@/lib/constants';
import { useAuthStore } from '@/store/auth';

export function useReportHref() {
  const user = useAuthStore((state) => state.user);
  const hydrated = useAuthStore((state) => state.hydrated);
  if (!hydrated || !user) return `/login?next=${encodeURIComponent(REPORT_FORM_PATH)}`;
  if (user.role === 'CITIZEN') return REPORT_FORM_PATH;
  return ROLE_HOME[user.role];
}

export function ReportIssueButton({
  size = 'lg',
  variant = 'secondary',
  label = 'Report an Issue',
}: {
  size?: 'default' | 'sm' | 'lg';
  variant?: 'default' | 'secondary' | 'outline';
  label?: string;
}) {
  const href = useReportHref();
  return (
    <Button asChild size={size} variant={variant}>
      <Link href={href}>{label}</Link>
    </Button>
  );
}
