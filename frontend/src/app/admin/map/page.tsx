'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { Select } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { PriorityBadge, StatusBadge } from '@/components/ui/badge';
import { ErrorState, LoadingState } from '@/components/shared/states';
import { PageHeader } from '@/components/shared/page-header';
import IssueMap from '@/components/maps/map-loader';
import { CATEGORIES, CATEGORY_LABELS, PRIORITIES, PRIORITY_LABELS, STATUSES, STATUS_LABELS } from '@/lib/constants';
import { getId } from '@/lib/utils';
import { adminService, usersService } from '@/services/admin.service';
import { getErrorMessage } from '@/services/api';
import type { MapReport, User } from '@/types/api';

type LayerKey = 'ALL' | 'HIGH' | 'ASSIGNED' | 'RESOLVED';

export default function AdminMapPage() {
  const [reports, setReports] = useState<MapReport[]>([]);
  const [selected, setSelected] = useState<MapReport | null>(null);
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');
  const [priority, setPriority] = useState('');
  const [assignedTo, setAssignedTo] = useState('');
  const [search, setSearch] = useState('');
  const [layer, setLayer] = useState<LayerKey>('ALL');
  const [workers, setWorkers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [data, fieldWorkers] = await Promise.all([
        adminService.map({
          status: status || undefined,
          category: category || undefined,
          priority: priority || undefined,
          assignedTo: assignedTo || undefined,
          search: search || undefined,
        }),
        usersService.fieldWorkers(),
      ]);
      setReports(data);
      setWorkers(fieldWorkers);
      setSelected(data[0] || null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [status, category, priority, assignedTo]);

  const visible = useMemo(() => {
    if (layer === 'HIGH') return reports.filter((item) => item.priority === 'HIGH' && item.status !== 'RESOLVED');
    if (layer === 'ASSIGNED') return reports.filter((item) => Boolean(item.assignedWorkerId));
    if (layer === 'RESOLVED') return reports.filter((item) => item.status === 'RESOLVED');
    return reports;
  }, [reports, layer]);

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Command center"
        title="Operations command map"
        description="Inspect live reports, priorities, assignments, and field context. Rain forecasts stay separate from confirmed reports."
      />
      <div className="flex flex-wrap gap-2">
        {[
          ['ALL', 'All reports'],
          ['HIGH', 'High priority'],
          ['ASSIGNED', 'Assigned workers'],
          ['RESOLVED', 'Resolved'],
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setLayer(key as LayerKey)}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold ${layer === key ? 'bg-navy text-white' : 'bg-white text-navy ring-1 ring-border'}`}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') void load();
          }}
          placeholder="Search reference, area, or description"
        />
        <Select value={status} onChange={(event) => setStatus(event.target.value)}>
          <option value="">All statuses</option>
          {STATUSES.map((item) => <option key={item} value={item}>{STATUS_LABELS[item]}</option>)}
        </Select>
        <Select value={category} onChange={(event) => setCategory(event.target.value)}>
          <option value="">All categories</option>
          {CATEGORIES.map((item) => <option key={item} value={item}>{CATEGORY_LABELS[item]}</option>)}
        </Select>
        <Select value={priority} onChange={(event) => setPriority(event.target.value)}>
          <option value="">All priorities</option>
          {PRIORITIES.map((item) => <option key={item} value={item}>{PRIORITY_LABELS[item]}</option>)}
        </Select>
        <Select value={assignedTo} onChange={(event) => setAssignedTo(event.target.value)}>
          <option value="">All workers</option>
          {workers.map((worker) => <option key={worker.id} value={worker.id}>{worker.name}</option>)}
        </Select>
      </div>
      <div className="grid gap-4 rounded-[2rem] bg-navy-deep p-3 lg:grid-cols-[2fr_1fr]">
        <IssueMap
          height={560}
          markers={visible.map((item) => ({
            id: getId(item),
            latitude: item.latitude,
            longitude: item.longitude,
            status: item.status,
            category: item.category,
            title: item.referenceCode,
            subtitle: `${CATEGORY_LABELS[item.category]}${item.landmark ? ` · ${item.landmark}` : ''}`,
          }))}
          selected={selected ? { latitude: selected.latitude, longitude: selected.longitude } : null}
        />
        <Card>
          <CardHeader><CardTitle>Selected report</CardTitle></CardHeader>
          <CardContent className="max-h-[560px] space-y-3 overflow-auto">
            {selected ? (
              <div className="rounded-xl border border-border p-3">
                <p className="font-medium text-navy">{selected.referenceCode}</p>
                <p className="text-xs text-muted">{CATEGORY_LABELS[selected.category]} · {selected.landmark || 'Area not listed'}</p>
                <div className="mt-2 flex gap-2">
                  <StatusBadge status={selected.status} />
                  <PriorityBadge priority={selected.priority} />
                </div>
                <Link href={`/admin/reports/${getId(selected)}`} className="mt-3 inline-block text-sm text-water">
                  Open full report, assignment, and NGO actions
                </Link>
              </div>
            ) : (
              <p className="text-sm text-muted">No reports match the current filters.</p>
            )}
            {visible.map((report) => (
              <button
                key={getId(report)}
                className="w-full rounded-xl border border-border p-3 text-left hover:bg-slate-50"
                onClick={() => setSelected(report)}
              >
                <p className="font-medium text-navy">{report.referenceCode}</p>
                <p className="text-xs text-muted">{CATEGORY_LABELS[report.category]}</p>
                <div className="mt-2 flex gap-2">
                  <StatusBadge status={report.status} />
                  <PriorityBadge priority={report.priority} />
                </div>
              </button>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
