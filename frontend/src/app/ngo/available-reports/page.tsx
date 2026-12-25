'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/states';
import { PageHeader } from '@/components/shared/page-header';
import { getErrorMessage } from '@/services/api';
import { ngoService } from '@/services/ngo.service';

export default function AvailableReportsPage() {
  const [items, setItems] = useState<Array<Record<string, unknown>>>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      setItems(await ngoService.availableReports());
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
      <PageHeader title="Available reports" description="High priority issues appear here automatically. Review a report and choose whether your organization will take it up." />
      {!items.length ? <EmptyState title="No available reports" description="New high priority issues will appear here for your organization to review." /> : null}
      {items.map((item) => {
        const report = (item.report || {}) as Record<string, unknown>;
        const participation = (item.participation || {}) as Record<string, unknown>;
        return (
          <Link key={String(report.id || participation._id)} href={`/ngo/assigned-reports/${String(report.id)}`} className="block rounded-2xl border border-border bg-white p-4">
            <p className="font-semibold text-navy">{String(report.referenceCode || 'Priority report')}</p>
            <p className="text-sm text-muted">{String(report.title || report.landmark || report.category || '')} · {String(report.priority || 'HIGH')} · {String(participation.status || 'AVAILABLE')}</p>
          </Link>
        );
      })}
    </div>
  );
}
