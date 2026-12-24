'use client';

import { FormEvent, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { ErrorState, LoadingState } from '@/components/shared/states';
import { PageHeader } from '@/components/shared/page-header';
import { ngoProjectService } from '@/services/impact.service';
import { getErrorMessage } from '@/services/api';

export default function NgoSponsorshipsPage() {
  const [items, setItems] = useState<Array<Record<string, unknown>>>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const load = async () => {
    try { setItems(await ngoProjectService.sponsorships()); } catch (err) { setError(getErrorMessage(err)); } finally { setLoading(false); }
  };
  useEffect(() => { void load(); }, []);
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (loading) return <LoadingState />;
  return (
    <div className="space-y-4">
      <PageHeader title="Sponsorship offers" description="Accept, decline, or discuss offers. Confirm received funds only after actual confirmation." />
      {items.map((item) => {
        const id = String(item._id || item.id);
        const status = String(item.status);
        return (
          <Card key={id}>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-2">
                <p className="font-semibold text-navy">{String((item.projectId as Record<string, unknown> | undefined)?.title || 'Project')}</p>
              </div>
              <p className="text-sm text-muted">
                {String((item.businessId as Record<string, unknown> | undefined)?.name || 'Business')} · Proposed {Number(item.amountProposed).toLocaleString()} · Committed {Number(item.amountCommitted).toLocaleString()} · Received {Number(item.amountReceived).toLocaleString()} · {status}
              </p>
              <p className="text-sm">{String(item.message || '')}</p>
              {status === 'PROPOSED' ? (
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" onClick={async () => { try { await ngoProjectService.respond(id, { action: 'ACCEPT', response: 'Offer accepted. Funding will be coordinated directly.' }); toast.success('Offer accepted'); await load(); } catch (err) { toast.error(getErrorMessage(err)); } }}>Accept</Button>
                  <Button size="sm" variant="outline" onClick={async () => { try { await ngoProjectService.respond(id, { action: 'DECLINE', response: 'Offer declined.' }); toast.success('Offer declined'); await load(); } catch (err) { toast.error(getErrorMessage(err)); } }}>Decline</Button>
                  <Button size="sm" variant="outline" onClick={async () => { try { await ngoProjectService.respond(id, { action: 'DISCUSS', response: 'We would like to discuss the terms.' }); toast.success('Discussion requested'); await load(); } catch (err) { toast.error(getErrorMessage(err)); } }}>Request discussion</Button>
                </div>
              ) : null}
              {['ACCEPTED', 'COMMITTED', 'RECEIVED_PENDING_VERIFICATION'].includes(status) ? (
                <ReceiptForm id={id} onDone={load} />
              ) : null}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

function ReceiptForm({ id, onDone }: { id: string; onDone: () => Promise<void> }) {
  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      await ngoProjectService.receipt(id, new FormData(event.currentTarget));
      toast.success('Receipt submitted for admin review');
      await onDone();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };
  return (
    <form className="grid gap-2 md:grid-cols-[160px_1fr_auto]" onSubmit={onSubmit}>
      <Input name="amountReceived" type="number" placeholder="Amount received" required />
      <Textarea name="notes" placeholder="Confirmation notes" />
      <Input name="image" type="file" accept="image/jpeg,image/png,image/webp" />
      <Button size="sm">Confirm received funds</Button>
    </form>
  );
}
