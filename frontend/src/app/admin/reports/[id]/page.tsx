'use client';

import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { PriorityBadge, StatusBadge } from '@/components/ui/badge';
import { ErrorState, LoadingState } from '@/components/shared/states';
import IssueMap from '@/components/maps/map-loader';
import { AnalysisCard } from '@/components/reports/analysis-card';
import { StatusTimeline } from '@/components/reports/status-timeline';
import { WeatherCard } from '@/components/weather/weather-card';
import { CATEGORIES, CATEGORY_LABELS, PRIORITIES, STATUS_TRANSITIONS } from '@/lib/constants';
import { reportTitle } from '@/lib/utils';
import { adminService, usersService } from '@/services/admin.service';
import { ngoService } from '@/services/ngo.service';
import { getErrorMessage } from '@/services/api';
import type { Assignment, ReportCategory, ReportDetail, ReportPriority, ReportStatus, User } from '@/types/api';

export default function AdminReportDetailPage() {
  const params = useParams<{ id: string }>();
  const [detail, setDetail] = useState<ReportDetail | null>(null);
  const [workers, setWorkers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [category, setCategory] = useState<ReportCategory>('OTHER');
  const [priority, setPriority] = useState<ReportPriority>('MEDIUM');
  const [notes, setNotes] = useState('');
  const [reason, setReason] = useState('Admin reviewed report');
  const [workerId, setWorkerId] = useState('');
  const [status, setStatus] = useState<ReportStatus | ''>('');
  const [duplicateOf, setDuplicateOf] = useState('');
  const [ngos, setNgos] = useState<Array<Record<string, unknown>>>([]);
  const [ngoId, setNgoId] = useState('');

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [reportDetail, fieldWorkers, ngoList] = await Promise.all([
        adminService.report(params.id),
        usersService.fieldWorkers(),
        ngoService.adminList({ status: 'VERIFIED' }),
      ]);
      setDetail(reportDetail);
      setWorkers(fieldWorkers);
      setNgos(ngoList.data);
      setCategory(reportDetail.report.category);
      setPriority(reportDetail.report.priority);
      setNotes(reportDetail.report.adminNotes || '');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [params.id]);

  if (loading) return <LoadingState />;
  if (error || !detail) return <ErrorState message={error || 'Report not found'} onRetry={load} />;

  const report = detail.report;
  const allowed = STATUS_TRANSITIONS[report.status];
  const assignment = detail.assignment as Assignment | null;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase text-muted">{report.referenceCode}</p>
        <h1 className="text-2xl font-semibold text-navy">{reportTitle(report)}</h1>
        <div className="mt-2 flex gap-2">
          <StatusBadge status={report.status} />
          <PriorityBadge priority={report.priority} />
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Citizen report</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p>{CATEGORY_LABELS[report.category]}</p>
            <p className="whitespace-pre-wrap">{report.description}</p>
            {report.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={report.imageUrl} alt="Report evidence" className="max-h-72 rounded-xl object-cover" />
            ) : null}
            <IssueMap selected={{ latitude: report.latitude, longitude: report.longitude }} height={240} />
          </CardContent>
        </Card>
        <div className="space-y-4">
          <AnalysisCard analysis={detail.analysis} />
          <WeatherCard weather={detail.weather} />
        </div>
      </div>
      <Card>
        <CardHeader><CardTitle>Review AI suggestions</CardTitle></CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2">
          <div>
            <Label>Category</Label>
            <Select value={category} onChange={(event) => setCategory(event.target.value as ReportCategory)}>
              {CATEGORIES.map((item) => <option key={item} value={item}>{CATEGORY_LABELS[item]}</option>)}
            </Select>
          </div>
          <div>
            <Label>Priority</Label>
            <Select value={priority} onChange={(event) => setPriority(event.target.value as ReportPriority)}>
              {PRIORITIES.map((item) => <option key={item} value={item}>{item}</option>)}
            </Select>
          </div>
          <div className="md:col-span-2">
            <Label>Admin notes</Label>
            <Textarea value={notes} onChange={(event) => setNotes(event.target.value)} />
          </div>
          <div className="md:col-span-2">
            <Label>Reason</Label>
            <Input value={reason} onChange={(event) => setReason(event.target.value)} />
          </div>
          <div className="flex flex-wrap gap-2 md:col-span-2">
            <Button
              onClick={async () => {
                try {
                  setDetail(await adminService.review(params.id, { category, priority, adminNotes: notes, reason }));
                  toast.success('Review saved');
                } catch (err) {
                  toast.error(getErrorMessage(err));
                }
              }}
            >
              Save review
            </Button>
            <Button
              variant="secondary"
              onClick={async () => {
                try {
                  setDetail(await adminService.review(params.id, { acceptAiSuggestion: true, category, priority, adminNotes: notes, reason: 'Accepted AI suggestion with admin confirmation' }));
                  toast.success('AI suggestion accepted');
                } catch (err) {
                  toast.error(getErrorMessage(err));
                }
              }}
            >
              Accept AI suggestion
            </Button>
            <Button
              variant="outline"
              onClick={async () => {
                try {
                  setDetail(await adminService.review(params.id, { requestInformation: true, adminNotes: notes, reason: 'Requested additional citizen information' }));
                  toast.success('Information requested');
                } catch (err) {
                  toast.error(getErrorMessage(err));
                }
              }}
            >
              Request more information
            </Button>
            <Button
              variant="outline"
              onClick={async () => {
                try {
                  await adminService.reanalyze(params.id);
                  await load();
                  toast.success('AI analysis refreshed');
                } catch (err) {
                  toast.error(getErrorMessage(err));
                }
              }}
            >
              Re-run AI
            </Button>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Assign field worker</CardTitle></CardHeader>
        <CardContent className="flex flex-wrap items-end gap-3">
          <div className="min-w-56 flex-1">
            <Label>Worker</Label>
            <Select value={workerId} onChange={(event) => setWorkerId(event.target.value)}>
              <option value="">Select worker</option>
              {workers.map((worker) => (
                <option key={worker.id} value={worker.id}>{worker.name} · {worker.email}</option>
              ))}
            </Select>
          </div>
          <Button
            disabled={!workerId}
            onClick={async () => {
              try {
                setDetail(await adminService.assign(params.id, { workerId, notes, reason: 'Assigned to field worker' }));
                toast.success('Worker assigned');
              } catch (err) {
                toast.error(getErrorMessage(err));
              }
            }}
          >
            Assign
          </Button>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Update status</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {!allowed.length ? <p className="text-sm text-muted">This report is in a terminal status.</p> : null}
          <Select value={status} onChange={(event) => setStatus(event.target.value as ReportStatus)}>
            <option value="">Select next status</option>
            {allowed.map((item) => <option key={item} value={item}>{item}</option>)}
          </Select>
          {status === 'DUPLICATE' ? (
            <Input placeholder="Original report ID" value={duplicateOf} onChange={(event) => setDuplicateOf(event.target.value)} />
          ) : null}
          <Input placeholder="Reason" value={reason} onChange={(event) => setReason(event.target.value)} />
          <Button
            disabled={!status}
            onClick={async () => {
              try {
                setDetail(await adminService.updateStatus(params.id, { status: status as ReportStatus, reason, duplicateOf: duplicateOf || undefined }));
                setStatus('');
                toast.success('Status updated');
              } catch (err) {
                toast.error(getErrorMessage(err));
              }
            }}
          >
            Apply status
          </Button>
        </CardContent>
      </Card>
      {assignment ? (
        <Card>
          <CardHeader><CardTitle>Assignment evidence</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p>Assignment status: {assignment.status}</p>
            {assignment.completionReport ? <p>{assignment.completionReport}</p> : null}
            <div className="grid gap-3 sm:grid-cols-2">
              {(assignment.afterImages || []).map((image) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={image.url} src={image.url} alt="Completion evidence" className="rounded-xl" />
              ))}
            </div>
          </CardContent>
        </Card>
      ) : null}
      <Card>
        <CardHeader><CardTitle>Share with NGO</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <Select value={ngoId} onChange={(event) => setNgoId(event.target.value)}>
            <option value="">Select verified NGO</option>
            {ngos.map((ngo) => (
              <option key={String(ngo._id || ngo.id)} value={String(ngo._id || ngo.id)}>{String(ngo.name)}</option>
            ))}
          </Select>
          <Button
            disabled={!ngoId}
            onClick={async () => {
              try {
                await ngoService.shareReport(params.id, { ngoIds: [ngoId], instructions: notes || undefined });
                toast.success('Report shared with NGO');
              } catch (err) {
                toast.error(getErrorMessage(err));
              }
            }}
          >
            Share report
          </Button>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Status history</CardTitle></CardHeader>
        <CardContent><StatusTimeline history={detail.statusHistory} /></CardContent>
      </Card>
    </div>
  );
}
