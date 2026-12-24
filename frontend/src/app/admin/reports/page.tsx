'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { PriorityBadge, StatusBadge } from '@/components/ui/badge';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/states';
import { PageHeader } from '@/components/shared/page-header';
import { CATEGORIES, CATEGORY_LABELS, PRIORITIES, STATUSES, STATUS_LABELS } from '@/lib/constants';
import { formatDate, getId, reportTitle } from '@/lib/utils';
import { adminService } from '@/services/admin.service';
import { getErrorMessage } from '@/services/api';
import type { Report } from '@/types/api';

export default function AdminReportsPage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');
  const [priority, setPriority] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await adminService.reports({
        page,
        limit: 10,
        search: search || undefined,
        status: status || undefined,
        category: category || undefined,
        priority: priority || undefined,
      });
      setReports(result.data);
      setTotalPages(result.meta?.totalPages ?? 1);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [page, status, category, priority]);

  return (
    <div className="space-y-4">
      <PageHeader title="Report management" description="Search, filter, and open citizen submissions for review." />
      <div className="grid gap-3 md:grid-cols-5">
        <Input placeholder="Search" value={search} onChange={(event) => setSearch(event.target.value)} />
        <Select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
          <option value="">All statuses</option>
          {STATUSES.map((item) => <option key={item} value={item}>{STATUS_LABELS[item]}</option>)}
        </Select>
        <Select value={category} onChange={(event) => { setCategory(event.target.value); setPage(1); }}>
          <option value="">All categories</option>
          {CATEGORIES.map((item) => <option key={item} value={item}>{CATEGORY_LABELS[item]}</option>)}
        </Select>
        <Select value={priority} onChange={(event) => { setPriority(event.target.value); setPage(1); }}>
          <option value="">All priorities</option>
          {PRIORITIES.map((item) => <option key={item} value={item}>{item}</option>)}
        </Select>
        <Button onClick={() => { setPage(1); load(); }}>Search</Button>
      </div>
      {loading ? <LoadingState /> : null}
      {error ? <ErrorState message={error} onRetry={load} /> : null}
      {!loading && !error && !reports.length ? <EmptyState title="No reports found" description="Adjust filters or wait for citizen submissions." /> : null}
      {!loading && reports.length ? (
        <div className="overflow-x-auto rounded-2xl border border-border bg-white">
          <table className="min-w-[960px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-muted">
              <tr>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">Title</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Created</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {reports.map((report) => (
                <tr key={getId(report)} className="border-t">
                  <td className="px-4 py-3">{report.referenceCode}</td>
                  <td className="px-4 py-3">{reportTitle(report)}</td>
                  <td className="px-4 py-3">{CATEGORY_LABELS[report.category]}</td>
                  <td className="px-4 py-3"><StatusBadge status={report.status} /></td>
                  <td className="px-4 py-3"><PriorityBadge priority={report.priority} /></td>
                  <td className="px-4 py-3">{formatDate(report.createdAt)}</td>
                  <td className="px-4 py-3"><Button asChild size="sm" variant="outline"><Link href={`/admin/reports/${getId(report)}`}>Open</Link></Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      <div className="flex justify-between">
        <Button variant="outline" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</Button>
        <p className="text-sm text-muted">Page {page} of {totalPages}</p>
        <Button variant="outline" disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)}>Next</Button>
      </div>
    </div>
  );
}
