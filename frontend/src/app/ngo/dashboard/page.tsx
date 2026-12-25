'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatCard } from '@/components/shared/stat-card';
import { ErrorState, LoadingState } from '@/components/shared/states';
import { PageHeader } from '@/components/shared/page-header';
import { getErrorMessage } from '@/services/api';
import { ngoService } from '@/services/ngo.service';

export default function NgoDashboardPage() {
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      setData(await ngoService.dashboard());
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  useEffect(() => {
    void load();
  }, []);

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!data) return <LoadingState />;

  const metrics = (data.metrics || {}) as Record<string, number>;
  const ngo = (data.ngo || {}) as Record<string, unknown>;
  const recent = (data.recent || []) as Array<Record<string, unknown>>;

  return (
    <div className="space-y-6">
      <PageHeader title="NGO operations" description="High priority issues appear here automatically. Your organization can choose which ones to take up. Administrators keep final complaint verification." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total projects" value={metrics.totalProjects ?? 0} />
        <StatCard label="Active projects" value={metrics.activeProjects ?? 0} />
        <StatCard label="Reports in view" value={metrics.shared ?? 0} />
        <StatCard label="Accepted reports" value={metrics.accepted ?? 0} />
        <StatCard label="Pending sponsorship offers" value={metrics.pendingSponsorships ?? 0} />
        <StatCard label="Confirmed support" value={metrics.confirmedSupport ?? 0} />
        <StatCard label="Available reports" value={metrics.available ?? 0} />
        <StatCard label="Completed activities" value={metrics.completed ?? 0} />
      </div>
      <Card>
        <CardHeader><CardTitle>Organization status</CardTitle></CardHeader>
        <CardContent className="text-sm text-muted">
          <p>{String(ngo.name || '')}</p>
          <p>Verification: {String(ngo.verificationStatus || 'PENDING')}</p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Priority issues ready for review</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {!recent.length ? <p className="text-sm text-muted">No high priority issues are waiting for review.</p> : null}
          {recent.map((item) => (
            <Link key={String(item._id || item.id)} href={`/ngo/assigned-reports/${String(item._id || item.id)}`} className="block rounded-xl border border-border p-3 text-sm">
              {String(item.referenceCode || 'Priority report')} · {String(item.title || item.landmark || item.category || '')}
            </Link>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
