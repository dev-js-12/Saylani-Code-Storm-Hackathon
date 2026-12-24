'use client';

import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PriorityBadge, StatusBadge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { ErrorState, LoadingState } from '@/components/shared/states';
import IssueMap from '@/components/maps/map-loader';
import { AnalysisCard } from '@/components/reports/analysis-card';
import { StatusTimeline } from '@/components/reports/status-timeline';
import { WeatherCard } from '@/components/weather/weather-card';
import { CATEGORY_LABELS } from '@/lib/constants';
import { formatDate, reportTitle } from '@/lib/utils';
import { getErrorMessage } from '@/services/api';
import { reportsService } from '@/services/reports.service';
import type { ReportDetail } from '@/types/api';

export default function CitizenReportDetailPage() {
  const params = useParams<{ id: string }>();
  const [detail, setDetail] = useState<ReportDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState('');

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setDetail(await reportsService.detail(params.id));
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

  const { report } = detail;
  const assignment = detail.assignment && 'afterImages' in detail.assignment ? detail.assignment : null;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-wide text-muted">{report.referenceCode}</p>
        <h1 className="text-2xl font-semibold text-navy">{reportTitle(report)}</h1>
        <div className="mt-2 flex gap-2">
          <StatusBadge status={report.status} />
          <PriorityBadge priority={report.priority} />
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Report information</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p><span className="font-medium">Category:</span> {CATEGORY_LABELS[report.category]}</p>
            <p className="whitespace-pre-wrap">{report.description}</p>
            <p><span className="font-medium">Submitted:</span> {formatDate(report.createdAt)}</p>
            {report.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={report.imageUrl} alt="Citizen evidence" className="max-h-72 rounded-xl object-cover" />
            ) : (
              <p className="text-muted">No image was attached.</p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Location</CardTitle></CardHeader>
          <CardContent>
            <IssueMap selected={{ latitude: report.latitude, longitude: report.longitude }} height={280} />
          </CardContent>
        </Card>
      </div>
      <AnalysisCard analysis={detail.analysis} />
      <WeatherCard weather={detail.weather} />
      <Card>
        <CardHeader><CardTitle>Status timeline</CardTitle></CardHeader>
        <CardContent><StatusTimeline history={detail.statusHistory} /></CardContent>
      </Card>
      {assignment?.afterImages?.length ? (
        <Card>
          <CardHeader><CardTitle>Resolution evidence</CardTitle></CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            {assignment.afterImages.map((image) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={image.url} src={image.url} alt="After resolution" className="rounded-xl object-cover" />
            ))}
          </CardContent>
        </Card>
      ) : null}
      {report.informationRequested ? (
        <Card>
          <CardHeader><CardTitle>Additional information requested</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <Textarea value={message} onChange={(event) => setMessage(event.target.value)} />
            <Button
              onClick={async () => {
                const form = new FormData();
                form.append('message', message);
                try {
                  setDetail(await reportsService.addInformation(params.id, form));
                  setMessage('');
                  toast.success('Information submitted');
                } catch (err) {
                  toast.error(getErrorMessage(err));
                }
              }}
            >
              Send information
            </Button>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
