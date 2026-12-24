'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { PriorityBadge, StatusBadge } from '@/components/ui/badge';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/states';
import { PageHeader } from '@/components/shared/page-header';
import { CATEGORY_LABELS } from '@/lib/constants';
import { formatDate, getId, reportTitle } from '@/lib/utils';
import { assignmentsService } from '@/services/assignments.service';
import { getErrorMessage } from '@/services/api';
import type { Assignment, Report } from '@/types/api';

export default function FieldWorkerAssignmentsPage() {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setAssignments(await assignmentsService.listAll());
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!assignments.length) {
    return <EmptyState title="No assigned reports" description="You only see work assigned to your account." />;
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Assigned reports" description="Open a case to accept work, add notes, and submit evidence." />
      <div className="overflow-x-auto rounded-2xl border border-border bg-white">
        <table className="min-w-[920px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-muted">
            <tr>
              <th className="px-4 py-3">Title</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Priority</th>
              <th className="px-4 py-3">Location</th>
              <th className="px-4 py-3">Assigned</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {assignments.map((assignment) => {
              const report = typeof assignment.reportId === 'object' ? (assignment.reportId as Report) : null;
              return (
                <tr key={getId(assignment)} className="border-t">
                  <td className="px-4 py-3">{report ? reportTitle(report) : '—'}</td>
                  <td className="px-4 py-3">{report ? CATEGORY_LABELS[report.category] : '—'}</td>
                  <td className="px-4 py-3">{report ? <PriorityBadge priority={report.priority} /> : '—'}</td>
                  <td className="px-4 py-3">{report ? `${report.latitude.toFixed(4)}, ${report.longitude.toFixed(4)}` : '—'}</td>
                  <td className="px-4 py-3">{formatDate(assignment.assignedAt)}</td>
                  <td className="px-4 py-3">{report ? <StatusBadge status={report.status} /> : assignment.status}</td>
                  <td className="px-4 py-3">
                    <Button asChild size="sm" variant="outline">
                      <Link href={`/field-worker/assignments/${getId(assignment)}`}>Open</Link>
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
