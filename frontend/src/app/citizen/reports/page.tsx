'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { PriorityBadge, StatusBadge } from '@/components/ui/badge';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/states';
import { PageHeader } from '@/components/shared/page-header';
import { CATEGORIES, CATEGORY_LABELS, STATUSES, STATUS_LABELS } from '@/lib/constants';
import { formatDate, getId, reportTitle } from '@/lib/utils';
import { getErrorMessage } from '@/services/api';
import { reportsService } from '@/services/reports.service';
import type { Report, ReportCategory, ReportStatus } from '@/types/api';

export default function CitizenReportsPage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setReports(await reportsService.mineAll(status ? (status as ReportStatus) : undefined));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [status]);

  const filtered = useMemo(() => {
    return reports.filter((report) => {
      const haystack = `${report.referenceCode} ${report.landmark ?? ''} ${report.description}`.toLowerCase();
      const matchesSearch = haystack.includes(search.toLowerCase());
      const matchesCategory = category ? report.category === category : true;
      return matchesSearch && matchesCategory;
    });
  }, [reports, search, category]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pageItems = filtered.slice((page - 1) * pageSize, page * pageSize);

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-4">
      <PageHeader title="My reports" description="Search, filter, and track the water issues you submitted." />
      <div className="grid gap-3 md:grid-cols-3">
        <Input placeholder="Search reports" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
        <Select value={category} onChange={(event) => { setCategory(event.target.value); setPage(1); }}>
          <option value="">All categories</option>
          {CATEGORIES.map((item) => <option key={item} value={item}>{CATEGORY_LABELS[item as ReportCategory]}</option>)}
        </Select>
        <Select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
          <option value="">All statuses</option>
          {STATUSES.map((item) => <option key={item} value={item}>{STATUS_LABELS[item]}</option>)}
        </Select>
      </div>
      {!pageItems.length ? (
        <EmptyState title="No matching reports" description="Try a different filter or submit a new report." />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-white">
          <table className="min-w-[920px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-muted">
              <tr>
                <th className="px-4 py-3">Title</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Submitted</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {pageItems.map((report) => (
                <tr key={getId(report)} className="border-t border-border">
                  <td className="max-w-xs px-4 py-3 font-medium text-navy">{reportTitle(report)}</td>
                  <td className="whitespace-nowrap px-4 py-3">{CATEGORY_LABELS[report.category]}</td>
                  <td className="whitespace-nowrap px-4 py-3">{formatDate(report.createdAt)}</td>
                  <td className="px-4 py-3"><StatusBadge status={report.status} /></td>
                  <td className="px-4 py-3"><PriorityBadge priority={report.priority} /></td>
                  <td className="whitespace-nowrap px-4 py-3">{report.latitude.toFixed(4)}, {report.longitude.toFixed(4)}</td>
                  <td className="px-4 py-3">
                    <Button asChild size="sm" variant="outline"><Link href={`/citizen/reports/${getId(report)}`}>Details</Link></Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="flex items-center justify-between">
        <Button variant="outline" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</Button>
        <p className="text-sm text-muted">Page {page} of {totalPages}</p>
        <Button variant="outline" disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)}>Next</Button>
      </div>
    </div>
  );
}
