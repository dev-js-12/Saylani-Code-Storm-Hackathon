'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/states';
import { PageHeader } from '@/components/shared/page-header';
import { getErrorMessage } from '@/services/api';
import { ngoService } from '@/services/ngo.service';

export default function NgoActivitiesPage() {
  const [items, setItems] = useState<Array<Record<string, unknown>>>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      setItems(await ngoService.activities());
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
      <PageHeader title="Activities" description="Track response work and submit evidence for administrator review." />
      {!items.length ? <EmptyState title="No activities yet" description="Create an activity from an accepted report." /> : null}
      {items.map((item) => (
        <Card key={String(item._id || item.id)}>
          <CardContent className="space-y-2">
            <p className="font-semibold text-navy">{String(item.title)}</p>
            <p className="text-sm text-muted">{String(item.description)}</p>
            <p className="text-xs text-muted">{String(item.status)} · {String(item.progress)}%</p>
            <Input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={async (event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                const payload = new FormData();
                payload.append('image', file);
                payload.append('progress', String(item.progress ?? 50));
                try {
                  await ngoService.updateActivity(String(item._id || item.id), payload);
                  toast.success('Evidence uploaded');
                  void load();
                } catch (err) {
                  toast.error(getErrorMessage(err));
                }
              }}
            />
            <Button
              size="sm"
              onClick={async () => {
                const payload = new FormData();
                payload.append('submit', 'true');
                payload.append('progress', '100');
                try {
                  await ngoService.updateActivity(String(item._id || item.id), payload);
                  toast.success('Completion submitted');
                  void load();
                } catch (err) {
                  toast.error(getErrorMessage(err));
                }
              }}
            >
              Submit completion
            </Button>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
