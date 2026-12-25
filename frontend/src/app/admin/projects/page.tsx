'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { LoadingState } from '@/components/shared/states';

export default function AdminProjectsPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/admin/ngos');
  }, [router]);
  return <LoadingState label="Opening NGO management…" />;
}
