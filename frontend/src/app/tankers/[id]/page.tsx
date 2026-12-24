'use client';

import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { PublicFooter, PublicHeader } from '@/components/layout/public-shell';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ErrorState, LoadingState } from '@/components/shared/states';
import { impactService, tankerService } from '@/services/impact.service';
import { getErrorMessage } from '@/services/api';
import { useAuthStore } from '@/store/auth';
import { KARACHI_AREAS } from '@/lib/constants';

export default function TankerDetailPage() {
  const params = useParams<{ id: string }>();
  const user = useAuthStore((state) => state.user);
  const [provider, setProvider] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [location, setLocation] = useState('Korangi Sector 33, Karachi');

  const load = async () => {
    try {
      setProvider(await impactService.tanker(params.id));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  useEffect(() => {
    void load();
  }, [params.id]);

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!provider) return <LoadingState />;
  const vehicles = (provider.vehicles || []) as Array<Record<string, unknown>>;
  const area = KARACHI_AREAS.find((item) => location.toLowerCase().includes(item.name.toLowerCase())) || KARACHI_AREAS[5];

  return (
    <div className="min-h-screen">
      <PublicHeader />
      <main className="mx-auto max-w-3xl space-y-6 px-4 py-10">
        <div className="flex items-center gap-2">
          <h1 className="text-3xl font-semibold text-navy">{String(provider.name)}</h1>
        </div>
        <p className="text-sm text-muted">{String(provider.address)} · {String(provider.waterSource)}</p>
        <Card><CardContent className="space-y-2 text-sm">
          {vehicles.map((vehicle) => (
            <p key={String(vehicle.id)}>{String(vehicle.registrationNumber)} · {String(vehicle.capacityGallons)} gallons · {String(vehicle.availability)}</p>
          ))}
        </CardContent></Card>
        {user?.role === 'CITIZEN' ? (
          <Card><CardContent className="space-y-3">
            <Input value={location} onChange={(event) => setLocation(event.target.value)} />
            <Button onClick={async () => {
              try {
                await tankerService.book({
                  providerId: String(provider.id),
                  location,
                  latitude: area.latitude,
                  longitude: area.longitude,
                  capacityGallons: 2000,
                });
                toast.success('Booking request submitted');
              } catch (err) {
                toast.error(getErrorMessage(err));
              }
            }}>Request booking</Button>
          </CardContent></Card>
        ) : (
          <p className="text-sm text-muted">Citizens can request a booking after signing in.</p>
        )}
      </main>
      <PublicFooter />
    </div>
  );
}
