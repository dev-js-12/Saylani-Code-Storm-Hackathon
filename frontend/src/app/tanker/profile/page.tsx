'use client';

import { FormEvent, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ErrorState, LoadingState } from '@/components/shared/states';
import { PageHeader } from '@/components/shared/page-header';
import { tankerService } from '@/services/impact.service';
import { getErrorMessage } from '@/services/api';

export default function TankerProfilePage() {
  const [provider, setProvider] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = async () => {
    try {
      const data = await tankerService.dashboard();
      setProvider((data.provider || {}) as Record<string, unknown>);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };
  useEffect(() => { void load(); }, []);
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!provider) return <LoadingState />;
  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      await tankerService.updateProfile({
        serviceAreas: String(form.get('serviceAreas') || '').split(',').map((item) => item.trim()).filter(Boolean),
        ratePerDelivery: Number(form.get('ratePerDelivery')),
        waterSource: String(form.get('waterSource') || ''),
        phone: String(form.get('phone') || ''),
      });
      toast.success('Provider profile updated');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };
  return (
    <div className="space-y-4">
      <PageHeader title="Provider profile" description="Update service areas, listed rate, water source note, and phone." />
      <Card><CardContent>
        <form className="space-y-3" onSubmit={onSubmit}>
          <Input name="serviceAreas" defaultValue={(provider.serviceAreas as string[] | undefined)?.join(', ')} />
          <Input name="ratePerDelivery" type="number" defaultValue={String(provider.ratePerDelivery || '')} />
          <Input name="waterSource" defaultValue={String(provider.waterSource || '')} />
          <Input name="phone" defaultValue={String(provider.phone || '')} />
          <Button>Save profile</Button>
        </form>
      </CardContent></Card>
    </div>
  );
}
