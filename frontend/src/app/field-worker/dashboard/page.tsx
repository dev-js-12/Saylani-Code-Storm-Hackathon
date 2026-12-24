'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatCard } from '@/components/shared/stat-card';
import { EmptyState, ErrorState, SkeletonGrid } from '@/components/shared/states';
import { PageHeader } from '@/components/shared/page-header';
import { FadeIn } from '@/components/motion/reveal';
import { formatDate, getId, reportTitle } from '@/lib/utils';
import { assignmentsService } from '@/services/assignments.service';
import { getErrorMessage } from '@/services/api';
import type { Assignment, Report } from '@/types/api';

function asReport(assignment: Assignment): Report | null {
  return typeof assignment.reportId === 'object' ? assignment.reportId : null;
}

export default function FieldWorkerDashboardPage() {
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

  if (loading) return <SkeletonGrid />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const pending = assignments.filter((item) => item.status === 'ASSIGNED').length;
  const inProgress = assignments.filter((item) => ['ACCEPTED', 'IN_PROGRESS'].includes(item.status)).length;
  const completed = assignments.filter((item) => item.status === 'COMPLETED').length;

  return (
    <FadeIn className="space-y-6">
      <PageHeader
        eyebrow="Field operations"
        title="Field worker dashboard"
        description="Review assigned reports, update progress, and submit completion evidence."
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Assigned" value={assignments.length} />
        <StatCard label="Pending" value={pending} />
        <StatCard label="In progress" value={inProgress} />
        <StatCard label="Completed" value={completed} />
      </div>
      <Card>
        <CardHeader><CardTitle>Recent assignments</CardTitle></CardHeader>
        <CardContent>
          {!assignments.length ? (
            <EmptyState title="No assignments" description="New work will appear here after an administrator assigns a report." />
          ) : (
            <div className="space-y-2">
              {assignments.slice(0, 6).map((assignment) => {
                const report = asReport(assignment);
                return (
                  <Link key={getId(assignment)} href={`/field-worker/assignments/${getId(assignment)}`} className="block rounded-xl border border-border p-3 transition hover:bg-slate-50">
                    <p className="font-medium text-navy">{report ? reportTitle(report) : 'Assigned report'}</p>
                    <p className="text-xs text-muted">{assignment.status} · {formatDate(assignment.assignedAt)}</p>
                  </Link>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </FadeIn>
  );
}
