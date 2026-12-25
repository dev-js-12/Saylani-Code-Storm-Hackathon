'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { ErrorState, LoadingState } from '@/components/shared/states';
import { PageHeader } from '@/components/shared/page-header';
import { businessService } from '@/services/impact.service';
import { getErrorMessage } from '@/services/api';

export default function BusinessSponsorshipsPage() {
  const [items, setItems] = useState<Array<Record<string, unknown>>>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const load = async () => {
    try { setItems(await businessService.sponsorships()); } catch (err) { setError(getErrorMessage(err)); } finally { setLoading(false); }
  };
  useEffect(() => { void load(); }, []);
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (loading) return <LoadingState />;
  return (
    <div className="space-y-4">
      <PageHeader title="My sponsorships" description="Track funds added to NGO projects from your business account." />
      {items.map((item) => (
        <Card key={String(item._id || item.id)}>
          <CardContent className="space-y-1 text-sm">
            <p className="font-semibold text-navy">{String((item.projectId as Record<string, unknown> | undefined)?.title || 'Project')}</p>
            <p>NGO: {String((item.ngoId as Record<string, unknown> | undefined)?.name || '')}</p>
            <p>Proposed {Number(item.amountProposed).toLocaleString()} · Committed {Number(item.amountCommitted).toLocaleString()} · Received {Number(item.amountReceived).toLocaleString()}</p>
            <p>Status: {String(item.status)}</p>
            <p className="text-muted">{String(item.status) === 'RECEIVED_VERIFIED' ? 'Funds added to the project' : String(item.ngoResponse || 'Sponsorship recorded')}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
