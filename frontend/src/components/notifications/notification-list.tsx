'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/states';
import { PageHeader } from '@/components/shared/page-header';
import { formatDate } from '@/lib/utils';
import { getErrorMessage } from '@/services/api';
import { notificationsService, type AppNotification } from '@/services/notifications.service';

export function NotificationListPage() {
  const [items, setItems] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await notificationsService.list();
      setItems(data.items);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Notifications"
        description="Rain alerts and operational updates from the live notification service."
        actions={<Button variant="outline" onClick={() => notificationsService.markAllRead().then(load)}>Mark all read</Button>}
      />
      {loading ? <LoadingState /> : null}
      {error ? <ErrorState message={error} onRetry={load} /> : null}
      {!loading && !items.length ? <EmptyState title="No notifications" description="Alerts appear here when the backend creates them." /> : null}
      {items.map((item) => (
        <Card key={item._id || item.id}>
          <CardContent>
            <p className="font-semibold text-navy">{item.title}</p>
            <p className="mt-1 text-sm text-muted">{item.body}</p>
            <p className="mt-2 text-xs text-muted">{formatDate(item.createdAt)}{item.readAt ? ' · Read' : ''}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
