'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ErrorState, LoadingState } from '@/components/shared/states';
import { PageHeader } from '@/components/shared/page-header';
import { adminImpactService } from '@/services/impact.service';
import { getErrorMessage } from '@/services/api';

export default function AdminSponsorshipsPage() {
  const [items, setItems] = useState<Array<Record<string, unknown>>>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const load = async () => {
    try { setItems((await adminImpactService.sponsorships()).data); } catch (err) { setError(getErrorMessage(err)); } finally { setLoading(false); }
  };
  useEffect(() => { void load(); }, []);
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (loading) return <LoadingState />;
  return (
    <div className="space-y-4">
      <PageHeader title="Sponsorship evidence" description="Verified received amounts appear in project funding only after review. Proposed offers stay separate." />
      {items.map((item) => {
        const id = String(item._id || item.id);
        return (
          <Card key={id}>
            <CardContent className="space-y-2">
              <p className="font-semibold text-navy">{String((item.projectId as Record<string, unknown> | undefined)?.title || 'Project')}</p>
              <p className="text-sm text-muted">
                {String((item.businessId as Record<string, unknown> | undefined)?.name || 'Business')} · {String((item.ngoId as Record<string, unknown> | undefined)?.name || 'NGO')} · {String(item.status)}
              </p>
              <p className="text-sm">Proposed {Number(item.amountProposed).toLocaleString()} · Committed {Number(item.amountCommitted).toLocaleString()} · Received {Number(item.amountReceived).toLocaleString()}</p>
              {String(item.status) === 'RECEIVED_PENDING_VERIFICATION' ? (
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" onClick={async () => { try { await adminImpactService.reviewSponsorship(id, { status: 'APPROVED', recognitionApproved: true }); toast.success('Funding verified'); await load(); } catch (err) { toast.error(getErrorMessage(err)); } }}>Verify received funds</Button>
                  <Button size="sm" variant="outline" onClick={async () => { try { await adminImpactService.reviewSponsorship(id, { status: 'REJECTED' }); toast.success('Evidence rejected'); await load(); } catch (err) { toast.error(getErrorMessage(err)); } }}>Reject evidence</Button>
                </div>
              ) : null}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
