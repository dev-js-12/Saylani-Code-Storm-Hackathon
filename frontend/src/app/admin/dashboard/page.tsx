'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PriorityBadge, StatusBadge } from '@/components/ui/badge';
import { StatCard } from '@/components/shared/stat-card';
import { ErrorState, SkeletonGrid } from '@/components/shared/states';
import { PageHeader } from '@/components/shared/page-header';
import { CategoryChart, StatusChart } from '@/components/analytics/charts';
import IssueMap from '@/components/maps/map-loader';
import { FadeIn } from '@/components/motion/reveal';
import { CATEGORY_LABELS } from '@/lib/constants';
import { formatDate, getId } from '@/lib/utils';
import { adminService } from '@/services/admin.service';
import { getErrorMessage } from '@/services/api';
import type { AnalyticsSummary, MapReport } from '@/types/api';

export default function AdminDashboardPage() {
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [mapReports, setMapReports] = useState<MapReport[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [analytics, map] = await Promise.all([adminService.analytics(), adminService.map()]);
      setSummary(analytics);
      setMapReports(map);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) return <SkeletonGrid count={6} />;
  if (error || !summary) return <ErrorState message={error || 'Analytics unavailable'} onRetry={load} />;

  const pending = (summary.byStatus.SUBMITTED || 0) + (summary.byStatus.UNDER_REVIEW || 0);

  return (
    <FadeIn className="space-y-6">
      <PageHeader eyebrow="Operations" title="Admin dashboard" description={summary.disclaimer} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Total reports" value={summary.totals.totalReports} />
        <StatCard label="Pending review" value={pending} />
        <StatCard label="High priority" value={summary.totals.highPriority ?? 0} />
        <StatCard label="Assigned" value={summary.byStatus.ASSIGNED || 0} />
        <StatCard label="In progress" value={summary.byStatus.IN_PROGRESS || 0} />
        <StatCard label="Resolved" value={summary.totals.resolvedReports} />
        <StatCard label="Active NGOs" value={summary.totals.activeNgos ?? 0} />
        <StatCard label="Field workers" value={summary.totals.fieldWorkers} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <CategoryChart data={summary.byCategory} />
        <StatusChart data={summary.byStatus} />
      </div>
      <Card>
        <CardHeader><CardTitle>Geographic overview</CardTitle></CardHeader>
        <CardContent>
          <IssueMap
            height={360}
            markers={mapReports.map((item) => ({
              id: getId(item),
              latitude: item.latitude,
              longitude: item.longitude,
              status: item.status,
              category: item.category,
              title: item.referenceCode,
              subtitle: CATEGORY_LABELS[item.category],
            }))}
          />
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Recent reports</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {summary.recentReports.map((report) => (
            <Link key={getId(report)} href={`/admin/reports/${getId(report)}`} className="flex items-center justify-between rounded-xl border border-border p-3 transition hover:bg-slate-50">
              <div>
                <p className="font-medium text-navy">{report.referenceCode}</p>
                <p className="text-xs text-muted">{CATEGORY_LABELS[report.category]} · {formatDate(report.createdAt)}</p>
              </div>
              <div className="flex gap-2">
                <PriorityBadge priority={report.priority} />
                <StatusBadge status={report.status} />
              </div>
            </Link>
          ))}
        </CardContent>
      </Card>
    </FadeIn>
  );
}
