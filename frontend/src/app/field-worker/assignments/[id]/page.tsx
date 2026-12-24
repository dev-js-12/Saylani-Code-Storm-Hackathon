'use client';

import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { PriorityBadge, StatusBadge } from '@/components/ui/badge';
import { ErrorState, LoadingState } from '@/components/shared/states';
import IssueMap from '@/components/maps/map-loader';
import { AnalysisCard } from '@/components/reports/analysis-card';
import { StatusTimeline } from '@/components/reports/status-timeline';
import { ALLOWED_IMAGE_TYPES, CATEGORY_LABELS, MAX_IMAGE_BYTES } from '@/lib/constants';
import { reportTitle } from '@/lib/utils';
import { assignmentsService, type AssignmentDetail } from '@/services/assignments.service';
import { getErrorMessage } from '@/services/api';

export default function FieldWorkerAssignmentDetailPage() {
  const params = useParams<{ id: string }>();
  const [detail, setDetail] = useState<AssignmentDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [completion, setCompletion] = useState('');

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setDetail(await assignmentsService.detail(params.id));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [params.id]);

  const upload = async (kind: 'before' | 'after', file?: File) => {
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.includes(file.type) || file.size > MAX_IMAGE_BYTES) {
      toast.error('Use a JPEG, PNG, or WebP image up to 5 MB.');
      return;
    }
    try {
      await assignmentsService.uploadEvidence(params.id, kind, file);
      toast.success(`${kind} image uploaded`);
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (loading) return <LoadingState />;
  if (error || !detail) return <ErrorState message={error || 'Assignment not found'} onRetry={load} />;

  const { assignment, report } = detail;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-navy">{reportTitle(report)}</h1>
        <div className="mt-2 flex gap-2">
          <StatusBadge status={report.status} />
          <PriorityBadge priority={report.priority} />
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Complaint</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p>{CATEGORY_LABELS[report.category]}</p>
            <p className="whitespace-pre-wrap">{report.description}</p>
            {report.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={report.imageUrl} alt="Citizen evidence" className="max-h-64 rounded-xl object-cover" />
            ) : null}
            <IssueMap selected={{ latitude: report.latitude, longitude: report.longitude }} height={240} />
          </CardContent>
        </Card>
        <AnalysisCard analysis={detail.analysis} />
      </div>
      <Card>
        <CardHeader><CardTitle>Work actions</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Button
              disabled={assignment.status !== 'ASSIGNED'}
              onClick={async () => {
                try {
                  setDetail(await assignmentsService.updateStatus(params.id, 'ACCEPTED', 'Accepted assignment'));
                  toast.success('Assignment accepted');
                } catch (err) {
                  toast.error(getErrorMessage(err));
                }
              }}
            >
              Accept assignment
            </Button>
            <Button
              variant="secondary"
              disabled={!['ASSIGNED', 'ACCEPTED'].includes(assignment.status)}
              onClick={async () => {
                try {
                  setDetail(await assignmentsService.updateStatus(params.id, 'IN_PROGRESS', 'Started field work'));
                  toast.success('Work started');
                } catch (err) {
                  toast.error(getErrorMessage(err));
                }
              }}
            >
              Start work
            </Button>
          </div>
          <div>
            <Label>Progress note</Label>
            <Textarea value={note} onChange={(event) => setNote(event.target.value)} />
            <Button
              className="mt-2"
              variant="outline"
              onClick={async () => {
                try {
                  await assignmentsService.addNote(params.id, note);
                  setNote('');
                  toast.success('Note added');
                  await load();
                } catch (err) {
                  toast.error(getErrorMessage(err));
                }
              }}
            >
              Add note
            </Button>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <Label>Before image</Label>
              <Input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => upload('before', event.target.files?.[0])} />
            </div>
            <div>
              <Label>After image</Label>
              <Input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => upload('after', event.target.files?.[0])} />
            </div>
          </div>
          <div>
            <Label>Completion report</Label>
            <Textarea value={completion} onChange={(event) => setCompletion(event.target.value)} />
            <Button
              className="mt-2"
              onClick={async () => {
                try {
                  setDetail(await assignmentsService.complete(params.id, completion));
                  toast.success('Completion submitted for admin verification');
                } catch (err) {
                  toast.error(getErrorMessage(err));
                }
              }}
            >
              Submit completion
            </Button>
          </div>
          {(assignment.progressNotes || []).map((item) => (
            <p key={item.createdAt} className="rounded-lg bg-slate-50 p-2 text-sm">{item.note}</p>
          ))}
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Status history</CardTitle></CardHeader>
        <CardContent><StatusTimeline history={detail.statusHistory} /></CardContent>
      </Card>
    </div>
  );
}
