'use client';

import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { ErrorState, LoadingState } from '@/components/shared/states';
import { PageHeader } from '@/components/shared/page-header';
import { getErrorMessage } from '@/services/api';
import { ngoService } from '@/services/ngo.service';

export default function NgoReportDetailPage() {
  const params = useParams<{ id: string }>();
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      setData(await ngoService.report(params.id));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  useEffect(() => {
    void load();
  }, [params.id]);

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!data) return <LoadingState />;

  const report = (data.report || {}) as Record<string, unknown>;
  const participation = (data.participation || {}) as Record<string, unknown>;

  return (
    <div className="space-y-4">
      <PageHeader title={String(report.referenceCode)} description="Complaint status remains under administrator control." />
      <Card>
        <CardContent className="space-y-2 text-sm">
          <p>Category: {String(report.category)}</p>
          <p>Priority: {String(report.priority)}</p>
          <p>Complaint status: {String(data.complaintStatus)}</p>
          <p>Participation: {String(participation.status)}</p>
          <p>{String(report.description)}</p>
          <p>Area: {String(report.landmark || `${report.latitude}, ${report.longitude}`)}</p>
          {participation.adminInstructions ? <p>Admin instructions: {String(participation.adminInstructions)}</p> : null}
        </CardContent>
      </Card>
      <Textarea value={note} onChange={(event) => setNote(event.target.value)} placeholder="Response note" />
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => ngoService.respond(params.id, { action: 'ACCEPT', note }).then(() => { toast.success('Report accepted'); void load(); }).catch((err) => toast.error(getErrorMessage(err)))}>Accept issue</Button>
        <Button variant="outline" onClick={() => ngoService.respond(params.id, { action: 'DECLINE', note }).then(() => { toast.success('Report declined'); void load(); }).catch((err) => toast.error(getErrorMessage(err)))}>Decline issue</Button>
        <Button variant="secondary" onClick={() => ngoService.updateParticipation(params.id, { status: 'IN_PROGRESS', note }).then(() => { toast.success('Marked in progress'); void load(); }).catch((err) => toast.error(getErrorMessage(err)))}>Mark in progress</Button>
        <Button variant="secondary" onClick={() => ngoService.createActivity({ reportId: params.id, title: `Response for ${String(report.referenceCode)}`, description: note || 'Started response activity for the shared report.' }).then(() => toast.success('Activity created')).catch((err) => toast.error(getErrorMessage(err)))}>Create activity</Button>
      </div>
    </div>
  );
}
