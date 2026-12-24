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
      <PageHeader title="Available reports" description="These reports were shared by an administrator. Accepting a report does not mark the complaint resolved." />
      {!items.length ? <EmptyState title="No available reports" description="Administrators share eligible reports with verified organizations." /> : null}
      {items.map((item) => {
        const report = (item.report || {}) as Record<string, unknown>;
        const participation = (item.participation || {}) as Record<string, unknown>;
        return (
          <Link key={String(report.id || participation._id)} href={`/ngo/assigned-reports/${String(report.id)}`} className="block rounded-2xl border border-border bg-white p-4">
            <p className="font-semibold text-navy">{String(report.referenceCode || 'Shared report')}</p>
            <p className="text-sm text-muted">{String(report.category || '')} · {String(participation.status || '')}</p>
          </Link>
        );
      })}
    </div>
  );
}
