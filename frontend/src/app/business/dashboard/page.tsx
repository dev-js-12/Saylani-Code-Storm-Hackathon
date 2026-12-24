'use client';

import { useEffect, useState } from 'react';
import { StatCard } from '@/components/shared/stat-card';
import { ErrorState, LoadingState } from '@/components/shared/states';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { businessService } from '@/services/impact.service';
import { getErrorMessage } from '@/services/api';

export default function BusinessDashboardPage() {
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = async () => {
    try { setData(await businessService.dashboard()); } catch (err) { setError(getErrorMessage(err)); }
  };
  useEffect(() => { void load(); }, []);
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!data) return <LoadingState />;
  const metrics = (data.metrics || {}) as Record<string, number>;
  const recent = (data.recent || []) as Array<Record<string, unknown>>;
  const business = (data.business || {}) as Record<string, unknown>;
  return (
    <div className="space-y-6">
      <PageHeader title="Business sponsorship" description="Offers, commitments, and verified receipts stay separate. Proposed amounts are not received funds." />
      <p className="text-sm text-muted">{String(business.name || '')}</p>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Total offers" value={metrics.totalOffers ?? 0} />
        <StatCard label="Active sponsorships" value={metrics.active ?? 0} />
        <StatCard label="Pending NGO responses" value={metrics.pending ?? 0} />
        <StatCard label="Supported projects" value={metrics.supportedProjects ?? 0} />
        <StatCard label="Committed funding" value={metrics.committedFunding ?? 0} />
        <StatCard label="Confirmed funding" value={metrics.confirmedFunding ?? 0} />
      </div>
      <Card>
        <CardHeader><CardTitle>Recent sponsorship activity</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {recent.map((item) => (
            <div key={String(item._id || item.id)} className="rounded-xl border border-border p-3 text-sm">
              {String((item.projectId as Record<string, unknown> | undefined)?.title || 'Project')} · {String(item.status)} · {Number(item.amountProposed).toLocaleString()} PKR
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
