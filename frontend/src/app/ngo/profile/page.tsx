'use client';

import { ProfileCard } from '@/components/shared/profile-card';
import { PageHeader } from '@/components/shared/page-header';

export default function NgoProfilePage() {
  return (
    <div className="space-y-4">
      <PageHeader title="Account profile" description="Manage the signed-in NGO user account." />
      <ProfileCard />
    </div>
  );
}
