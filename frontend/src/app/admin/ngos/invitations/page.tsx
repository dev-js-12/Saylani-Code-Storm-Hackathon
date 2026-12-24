'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/states';
import { PageHeader } from '@/components/shared/page-header';
import { formatDate } from '@/lib/utils';
import { getErrorMessage } from '@/services/api';
import { ngoService } from '@/services/ngo.service';

export default function InvitationsPage() {
  const [items, setItems] = useState<Array<Record<string, unknown>>>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const result = await ngoService.invitations();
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
      <PageHeader title="NGO invitations" description="Pending invitations can be revoked. Tokens are never listed after creation." />
      {!items.length ? <EmptyState title="No invitations" description="Create an invitation to onboard an organization." /> : null}
      {items.map((item) => (
        <Card key={String(item._id || item.id)}>
          <CardContent className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-navy">{String(item.organizationName)}</p>
              <p className="text-sm text-muted">{String(item.contactEmail)} · {String(item.status)}</p>
              <p className="text-xs text-muted">Expires {formatDate(String(item.expiresAt))}</p>
            </div>
            {item.status === 'PENDING' ? (
              <Button
                size="sm"
                variant="outline"
                onClick={() => ngoService.revokeInvitation(String(item._id || item.id)).then(() => { toast.success('Invitation revoked'); void load(); }).catch((err) => toast.error(getErrorMessage(err)))}
              >
                Revoke
              </Button>
            ) : null}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
