'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ErrorState, LoadingState } from '@/components/shared/states';
import { PageHeader } from '@/components/shared/page-header';
import { StatCard } from '@/components/shared/stat-card';
import { tankerService } from '@/services/impact.service';
import { getErrorMessage } from '@/services/api';

export default function TankerDashboardPage() {
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = async () => {
    try { setData(await tankerService.dashboard()); } catch (err) { setError(getErrorMessage(err)); }
  };
  useEffect(() => { void load(); }, []);
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!data) return <LoadingState />;
  const metrics = (data.metrics || {}) as Record<string, number>;
  const provider = (data.provider || {}) as Record<string, unknown>;
  const recent = (data.recent || []) as Array<Record<string, unknown>>;
  return (
    <div className="space-y-6">
      <PageHeader title="Tanker operations" description="Availability is listed from your fleet records. Live GPS tracking is not part of this release." />
      <p className="text-sm text-muted">{String(provider.name || '')} · {String(provider.verificationStatus || 'PENDING')}</p>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Total tankers" value={metrics.totalTankers ?? 0} />
        <StatCard label="Available tankers" value={metrics.available ?? 0} />
        <StatCard label="Busy tankers" value={metrics.busy ?? 0} />
        <StatCard label="Pending booking requests" value={metrics.pending ?? 0} />
        <StatCard label="Active deliveries" value={metrics.active ?? 0} />
        <StatCard label="Completed deliveries" value={metrics.completed ?? 0} />
      </div>
      <Card>
        <CardHeader><CardTitle>Recent bookings</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {recent.map((item) => (
            <div key={String(item._id || item.id)} className="rounded-xl border border-border p-3 text-sm">
              {String(item.location)} · {String(item.status)} · {String(item.capacityGallons)} gallons
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
