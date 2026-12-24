'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatCard } from '@/components/shared/stat-card';
import { ErrorState, SkeletonGrid } from '@/components/shared/states';
import { PageHeader } from '@/components/shared/page-header';
import { CategoryChart, PriorityChart, StatusChart, TrendChart } from '@/components/analytics/charts';
import { adminService } from '@/services/admin.service';
import { getErrorMessage } from '@/services/api';
import type { AnalyticsSummary } from '@/types/api';

export default function AdminAnalyticsPage() {
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setSummary(await adminService.analytics());
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) return <SkeletonGrid />;
  if (error || !summary) return <ErrorState message={error || 'Analytics unavailable'} onRetry={load} />;

  const unresolved = summary.totals.openReports;

  return (
    <div className="space-y-6">
      <PageHeader title="Analytics" description={summary.disclaimer} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total reports" value={summary.totals.totalReports} />
        <StatCard label="Resolved" value={summary.totals.resolvedReports} />
        <StatCard label="Unresolved / open" value={unresolved} />
        <StatCard label="Awaiting verification" value={summary.totals.awaitingVerification} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <CategoryChart data={summary.byCategory} />
        <StatusChart data={summary.byStatus} />
        <PriorityChart data={summary.byPriority} />
        <TrendChart data={summary.last7Days} />
      </div>
      <Card>
        <CardHeader><CardTitle>Monthly trends</CardTitle></CardHeader>
        <CardContent>
          <p className="text-sm text-muted">
            The analytics API currently returns a 7-day series, not a monthly aggregation. Monthly charts are unavailable until that endpoint exists.
          </p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Area-wise waterlogging clusters</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {!summary.waterloggingClusters.length ? (
            <p className="text-sm text-muted">No waterlogging clusters with two or more nearby submissions.</p>
          ) : (
            summary.waterloggingClusters.map((cluster) => (
              <p key={`${cluster.latitude}-${cluster.longitude}`} className="text-sm">
                {cluster.latitude}, {cluster.longitude} · {cluster.count} submissions
              </p>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
