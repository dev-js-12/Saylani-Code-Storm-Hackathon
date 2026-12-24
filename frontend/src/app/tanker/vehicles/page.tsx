'use client';

import { FormEvent, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { ErrorState, LoadingState } from '@/components/shared/states';
import { PageHeader } from '@/components/shared/page-header';
import { tankerService } from '@/services/impact.service';
import { getErrorMessage } from '@/services/api';

export default function TankerVehiclesPage() {
  const [items, setItems] = useState<Array<Record<string, unknown>>>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const load = async () => {
    try { setItems(await tankerService.vehicles()); } catch (err) { setError(getErrorMessage(err)); } finally { setLoading(false); }
  };
  useEffect(() => { void load(); }, []);
  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      await tankerService.addVehicle(new FormData(event.currentTarget));
      toast.success('Tanker added');
      event.currentTarget.reset();
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };
  if (error) return <ErrorState message={error} onRetry={load} />;
  return (
    <div className="space-y-4">
      <PageHeader title="Fleet" description="Add tankers and update availability." />
      <Card><CardContent>
        <form className="grid gap-3 md:grid-cols-2" onSubmit={onSubmit}>
          <Input name="registrationNumber" placeholder="Registration number" required />
          <Input name="capacityGallons" type="number" placeholder="Capacity in gallons" required />
          <Input name="driverName" placeholder="Driver name" required />
          <Input name="driverPhone" placeholder="Driver phone" />
          <Input name="image" type="file" accept="image/jpeg,image/png,image/webp" />
          <Button>Add tanker</Button>
        </form>
      </CardContent></Card>
      {loading ? <LoadingState /> : null}
      {items.map((item) => (
        <Card key={String(item._id || item.id)}>
          <CardContent className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <p className="font-semibold text-navy">{String(item.registrationNumber)}</p>
              </div>
              <p className="text-sm text-muted">{String(item.capacityGallons)} gallons · {String(item.driverName)} · {String(item.availability)}</p>
            </div>
            <Select
              value={String(item.availability)}
              onChange={async (event) => {
                try {
                  await tankerService.updateVehicle(String(item._id || item.id), { availability: event.target.value });
                  toast.success('Availability updated');
                  await load();
                } catch (err) {
                  toast.error(getErrorMessage(err));
                }
              }}
            >
              <option value="AVAILABLE">Available</option>
              <option value="BUSY">Busy</option>
              <option value="OFFLINE">Offline</option>
            </Select>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
