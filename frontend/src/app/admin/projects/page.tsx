'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ErrorState, LoadingState } from '@/components/shared/states';
import { PageHeader } from '@/components/shared/page-header';
import { adminImpactService } from '@/services/impact.service';
import { getErrorMessage } from '@/services/api';

export default function AdminProjectsPage() {
  const [items, setItems] = useState<Array<Record<string, unknown>>>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const load = async () => {
    try { setItems((await adminImpactService.projects()).data); } catch (err) { setError(getErrorMessage(err)); } finally { setLoading(false); }
  };
  useEffect(() => { void load(); }, []);
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (loading) return <LoadingState />;
  return (
    <div className="space-y-4">
      <PageHeader title="NGO project review" description="Publish projects only after review." />
      {items.map((item) => {
        const id = String(item._id || item.id);
        const ngo = (item.ngoId || {}) as Record<string, unknown>;
        return (
          <Card key={id}>
            <CardContent className="space-y-2">
              <p className="font-semibold text-navy">{String(item.title)}</p>
              <p className="text-sm text-muted">{String(ngo.name || 'NGO')} · {String(item.status)} · {String(item.locationName)}</p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={async () => { try { await adminImpactService.reviewProject(id, { status: 'PUBLISHED' }); toast.success('Project published'); await load(); } catch (err) { toast.error(getErrorMessage(err)); } }}>Publish</Button>
                <Button size="sm" variant="outline" onClick={async () => { try { await adminImpactService.reviewProject(id, { status: 'REJECTED', notes: 'Needs revision' }); toast.success('Project rejected'); await load(); } catch (err) { toast.error(getErrorMessage(err)); } }}>Reject</Button>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
