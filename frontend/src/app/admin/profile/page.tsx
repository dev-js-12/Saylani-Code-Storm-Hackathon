import { ProfileCard } from '@/components/shared/profile-card';

export default function AdminProfilePage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold text-navy">Admin profile</h1>
      <ProfileCard />
    </div>
  );
}
