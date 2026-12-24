'use client';

import { FormEvent, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ErrorState, LoadingState } from '@/components/shared/states';
import { PageHeader } from '@/components/shared/page-header';
import { businessService } from '@/services/impact.service';
import { getErrorMessage } from '@/services/api';

export default function BusinessProfilePage() {
  const [business, setBusiness] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = async () => {
    try {
      const data = await businessService.dashboard();
      setBusiness((data.business || {}) as Record<string, unknown>);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };
  useEffect(() => { void load(); }, []);
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!business) return <LoadingState />;
  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const source = new FormData(event.currentTarget);
    const payload = new FormData();
    for (const [key, value] of source.entries()) {
      if (value instanceof File && value.size === 0) continue;
      if (typeof value === 'string' && !value.trim()) continue;
      payload.append(key, value);
    }
    try {
      await businessService.updateProfile(payload);
      toast.success('Business profile updated');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };
  return (
    <div className="space-y-4">
      <PageHeader title="Business profile" description="Update public company details used on sponsorship records." />
      <Card><CardContent>
        <form className="space-y-3" onSubmit={onSubmit}>
          <Input name="name" defaultValue={String(business.name || '')} placeholder="Company name" />
          <Input name="category" defaultValue={String(business.category || '')} placeholder="Category" />
          <Input name="contactPerson" defaultValue={String(business.contactPerson || '')} placeholder="Contact person" />
          <Input name="phone" defaultValue={String(business.phone || '')} placeholder="Phone" />
          <Input name="website" defaultValue={String(business.website || '')} placeholder="Website" />
          <Input name="address" defaultValue={String(business.address || '')} placeholder="Address" />
          <Input name="logo" type="file" accept="image/jpeg,image/png,image/webp" />
          <Button>Save profile</Button>
        </form>
      </CardContent></Card>
    </div>
  );
}
