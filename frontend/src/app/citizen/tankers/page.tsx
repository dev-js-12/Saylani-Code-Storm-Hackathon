'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ErrorState, LoadingState } from '@/components/shared/states';
import { PageHeader } from '@/components/shared/page-header';
import { tankerService } from '@/services/impact.service';
import { getErrorMessage } from '@/services/api';

export default function CitizenTankersPage() {
  const [items, setItems] = useState<Array<Record<string, unknown>>>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const load = async () => {
    try { setItems(await tankerService.citizenBookings()); } catch (err) { setError(getErrorMessage(err)); } finally { setLoading(false); }
  };
  useEffect(() => { void load(); }, []);
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (loading) return <LoadingState />;
  if (!items.length) return (
    <div className="space-y-4">
      <PageHeader title="Tanker bookings" description="Browse verified providers, then track booking status here." />
      <div className="flex flex-wrap gap-2">
        <Button asChild><Link href="/tankers">Search tanker near your area</Link></Button>
        <Button asChild variant="outline"><Link href="/tankers">Browse verified providers</Link></Button>
      </div>
    </div>
  );
  return (
    <div className="space-y-4">
      <PageHeader title="Tanker bookings" description="Confirm delivery after the provider marks it delivered. Live GPS tracking is not shown." actions={<Button asChild><Link href="/tankers">Search tanker near your area</Link></Button>} />
      {items.map((item) => {
        const id = String(item._id || item.id);
        const provider = (item.providerId || {}) as Record<string, unknown>;
        return (
          <Card key={id}>
            <CardContent className="space-y-3">
              <p className="font-semibold text-navy">{String(provider.name || 'Provider')}</p>
              <p className="text-sm text-muted">{String(item.location)} · {String(item.capacityGallons)} gallons · {String(item.status)}</p>
              {String(item.status) === 'DELIVERED' ? (
                <form className="flex flex-wrap gap-2" onSubmit={async (event) => {
                  event.preventDefault();
                  const form = new FormData(event.currentTarget);
                  try {
                    await tankerService.confirm(id, { rating: Number(form.get('rating') || 5), complaint: String(form.get('complaint') || '') || undefined });
                    toast.success('Delivery confirmed');
                    await load();
                  } catch (err) {
                    toast.error(getErrorMessage(err));
                  }
                }}>
                  <Input name="rating" type="number" min={1} max={5} defaultValue="5" className="w-24" />
                  <Input name="complaint" placeholder="Optional complaint" />
                  <Button size="sm">Confirm delivery</Button>
                </form>
              ) : null}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
