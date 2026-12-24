'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { PageHeader } from '@/components/shared/page-header';
import { businessService } from '@/services/impact.service';

export default function BusinessRecognitionPage() {
  const [items, setItems] = useState<Array<Record<string, unknown>>>([]);
  useEffect(() => {
    businessService.sponsorships().then((data) => setItems(data.filter((item) => item.recognitionApproved))).catch(() => setItems([]));
  }, []);
  return (
    <div className="space-y-4">
      <PageHeader title="Sponsor recognition" description="Recognition appears only after admin-approved verified support." />
      {items.map((item) => (
        <Card key={String(item._id || item.id)}><CardContent>{String((item.projectId as Record<string, unknown> | undefined)?.title || 'Project')}</CardContent></Card>
      ))}
      {!items.length ? <p className="text-sm text-muted">No approved recognition records yet.</p> : null}
    </div>
  );
}
