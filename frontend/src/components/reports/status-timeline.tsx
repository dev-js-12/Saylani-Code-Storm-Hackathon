import { STATUS_LABELS } from '@/lib/constants';
import { formatDate } from '@/lib/utils';
import type { StatusHistoryEntry } from '@/types/api';

export function StatusTimeline({ history }: { history: StatusHistoryEntry[] }) {
  if (!history.length) {
    return <p className="text-sm text-muted">No status history recorded yet.</p>;
  }

  return (
    <ol className="space-y-4">
      {history.map((entry, index) => (
        <li key={entry.id || `${entry.toStatus}-${index}`} className="relative pl-6">
          <span className="absolute left-0 top-1.5 h-3 w-3 rounded-full bg-water" />
          {index < history.length - 1 ? (
            <span className="absolute left-[5px] top-5 h-[calc(100%+8px)] w-px bg-border" />
          ) : null}
          <p className="text-sm font-semibold text-navy">{STATUS_LABELS[entry.toStatus]}</p>
          <p className="text-xs text-muted">
            {formatDate(entry.createdAt)}
            {entry.actorName ? ` · ${entry.actorName}` : entry.actorRole ? ` · ${entry.actorRole}` : ''}
          </p>
          {entry.reason ? <p className="mt-1 text-sm text-foreground">{entry.reason}</p> : null}
        </li>
      ))}
    </ol>
  );
}
