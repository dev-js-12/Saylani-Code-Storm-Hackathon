'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ErrorState, LoadingState } from '@/components/shared/states';
import { PageHeader } from '@/components/shared/page-header';
import { tankerService } from '@/services/impact.service';
import { getErrorMessage } from '@/services/api';

export default function TankerBookingsPage() {
  const [items, setItems] = useState<Array<Record<string, unknown>>>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const load = async () => {
    try { setItems(await tankerService.bookings()); } catch (err) { setError(getErrorMessage(err)); } finally { setLoading(false); }
  };
  useEffect(() => { void load(); }, []);
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (loading) return <LoadingState />;
  return (
    <div className="space-y-4">
      <PageHeader title="Booking requests" description="Accept or decline requests, then update delivery status." />
      {items.map((item) => {
        const id = String(item._id || item.id);
        const status = String(item.status);
        return (
          <Card key={id}>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-2">
                <p className="font-semibold text-navy">{String(item.location)}</p>
              </div>
              <p className="text-sm text-muted">{String(item.capacityGallons)} gallons · {status}</p>
              <div className="flex flex-wrap gap-2">
                {status === 'REQUESTED' ? (
                  <>
                    <Button size="sm" onClick={async () => { try { await tankerService.respond(id, { action: 'ACCEPT' }); toast.success('Booking accepted'); await load(); } catch (err) { toast.error(getErrorMessage(err)); } }}>Accept</Button>
                    <Button size="sm" variant="outline" onClick={async () => { try { await tankerService.respond(id, { action: 'REJECT' }); toast.success('Booking declined'); await load(); } catch (err) { toast.error(getErrorMessage(err)); } }}>Decline</Button>
                  </>
                ) : null}
                {status === 'ACCEPTED' ? <Button size="sm" onClick={async () => { try { const form = new FormData(); form.append('status', 'IN_PROGRESS'); await tankerService.updateBooking(id, form); toast.success('Delivery started'); await load(); } catch (err) { toast.error(getErrorMessage(err)); } }}>Start delivery</Button> : null}
                {status === 'IN_PROGRESS' ? <Button size="sm" onClick={async () => { try { const form = new FormData(); form.append('status', 'DELIVERED'); await tankerService.updateBooking(id, form); toast.success('Marked delivered'); await load(); } catch (err) { toast.error(getErrorMessage(err)); } }}>Mark delivered</Button> : null}
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
