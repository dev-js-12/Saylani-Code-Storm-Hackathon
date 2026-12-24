'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/states';
import { PageHeader } from '@/components/shared/page-header';
import { getErrorMessage } from '@/services/api';
import { ngoService } from '@/services/ngo.service';

export default function AdminNgosPage() {
  const [items, setItems] = useState<Array<Record<string, unknown>>>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const result = await ngoService.adminList();
      setItems(result.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-4">
      <PageHeader
        title="NGO management"
        description="Invite, verify, and monitor organizations in the WaterWatch directory."
        actions={
          <div className="flex gap-2">
            <Button asChild variant="outline"><Link href="/admin/ngos/invitations">Invitations</Link></Button>
            <Button asChild><Link href="/admin/ngos/invite">Invite NGO</Link></Button>
          </div>
        }
      />
      {!items.length ? <EmptyState title="No NGOs registered" description="Create an invitation to onboard the first organization." /> : null}
      {items.map((item) => (
        <Card key={String(item._id || item.id)}>
          <CardContent className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-navy">{String(item.name)}</p>
              <p className="text-sm text-muted">{String(item.verificationStatus)}</p>
            </div>
            <Button asChild size="sm"><Link href={`/admin/ngos/${String(item._id || item.id)}`}>Review</Link></Button>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
