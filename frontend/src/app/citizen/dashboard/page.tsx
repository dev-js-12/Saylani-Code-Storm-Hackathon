'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PriorityBadge, StatusBadge } from '@/components/ui/badge';
import { StatCard } from '@/components/shared/stat-card';
import { EmptyState, ErrorState, SkeletonGrid } from '@/components/shared/states';
import { PageHeader } from '@/components/shared/page-header';
import { WeatherCard } from '@/components/weather/weather-card';
import { FadeIn } from '@/components/motion/reveal';
import { CATEGORY_LABELS, DEFAULT_MAP_CENTER } from '@/lib/constants';
import { formatDate, getId, reportTitle } from '@/lib/utils';
import { getErrorMessage } from '@/services/api';
import { reportsService } from '@/services/reports.service';
import { weatherService } from '@/services/weather.service';
import type { Report, WeatherSnapshot } from '@/types/api';

export default function CitizenDashboardPage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [weather, setWeather] = useState<WeatherSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const items = await reportsService.mineAll();
      setReports(items);
      const latest = items[0];
      const coords = latest
        ? { latitude: latest.latitude, longitude: latest.longitude }
        : { latitude: DEFAULT_MAP_CENTER[0], longitude: DEFAULT_MAP_CENTER[1] };
      try {
        setWeather(await weatherService.forecast(coords.latitude, coords.longitude));
      } catch {
        setWeather(null);
      }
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
  if (error) return <ErrorState message={error} onRetry={load} />;

  const pending = reports.filter((item) => ['SUBMITTED', 'UNDER_REVIEW'].includes(item.status)).length;
  const inProgress = reports.filter((item) => ['ASSIGNED', 'IN_PROGRESS'].includes(item.status)).length;
  const resolved = reports.filter((item) => item.status === 'RESOLVED').length;

  return (
    <FadeIn className="space-y-6">
      <PageHeader
        eyebrow="Citizen workspace"
        title="Citizen dashboard"
        description="Track your submitted water issue reports and local rainfall context."
        actions={
          <Button asChild>
            <Link href="/citizen/report/new">Submit a report</Link>
          </Button>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total reports" value={reports.length} />
        <StatCard label="Pending" value={pending} />
        <StatCard label="In progress" value={inProgress} />
        <StatCard label="Resolved" value={resolved} />
      </div>
      <WeatherCard weather={weather} />
      <div className="flex flex-wrap gap-2">
        <Button asChild variant="outline"><Link href="/citizen/settings">Rain alert settings</Link></Button>
        <Button asChild variant="outline"><Link href="/nearby-essentials">Nearby rain essentials</Link></Button>
        <Button asChild variant="outline"><Link href="/citizen/routes">Route guidance</Link></Button>
        <Button asChild variant="outline"><Link href="/map">Public map</Link></Button>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Recent reports</CardTitle>
        </CardHeader>
        <CardContent>
          {!reports.length ? (
            <EmptyState
              title="No reports yet"
              description="Submit your first water issue report to start tracking progress."
              action={
                <Button asChild>
                  <Link href="/citizen/report/new">Report an issue</Link>
                </Button>
              }
            />
          ) : (
            <div className="space-y-3">
              {reports.slice(0, 5).map((report) => (
                <Link key={getId(report)} href={`/citizen/reports/${getId(report)}`} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border p-3 transition hover:bg-slate-50">
                  <div>
                    <p className="font-medium text-navy">{reportTitle(report)}</p>
                    <p className="text-xs text-muted">{CATEGORY_LABELS[report.category]} · {formatDate(report.createdAt)}</p>
                  </div>
                  <div className="flex gap-2">
                    <PriorityBadge priority={report.priority} />
                    <StatusBadge status={report.status} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </FadeIn>
  );
}
