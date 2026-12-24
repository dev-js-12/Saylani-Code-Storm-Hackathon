import { cn } from '@/lib/utils';
import { PRIORITY_LABELS, STATUS_LABELS } from '@/lib/constants';
import type { ReportPriority, ReportStatus } from '@/types/api';

const statusStyles: Record<ReportStatus, string> = {
  SUBMITTED: 'bg-slate-100 text-slate-700',
  UNDER_REVIEW: 'bg-amber-100 text-amber-800',
  ASSIGNED: 'bg-sky-100 text-sky-800',
  IN_PROGRESS: 'bg-indigo-100 text-indigo-800',
  RESOLVED: 'bg-teal-100 text-teal-800',
  REJECTED: 'bg-red-100 text-red-800',
  DUPLICATE: 'bg-zinc-200 text-zinc-700',
};

const priorityStyles: Record<ReportPriority, string> = {
  LOW: 'bg-emerald-50 text-emerald-700',
  MEDIUM: 'bg-amber-50 text-amber-800',
  HIGH: 'bg-rose-50 text-rose-700',
};

export function StatusBadge({ status }: { status: ReportStatus }) {
  return (
    <span className={cn('inline-flex rounded-full px-2.5 py-1 text-xs font-semibold', statusStyles[status])}>
      {STATUS_LABELS[status]}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: ReportPriority }) {
  return (
    <span className={cn('inline-flex rounded-full px-2.5 py-1 text-xs font-semibold', priorityStyles[priority])}>
      {PRIORITY_LABELS[priority]}
    </span>
  );
}
