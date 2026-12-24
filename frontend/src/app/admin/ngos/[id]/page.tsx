'use client';

import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ErrorState, LoadingState } from '@/components/shared/states';
import { PageHeader } from '@/components/shared/page-header';
import { getErrorMessage } from '@/services/api';
import { ngoService } from '@/services/ngo.service';

export default function AdminNgoDetailPage() {
  const params = useParams<{ id: string }>();
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      setData(await ngoService.adminGet(params.id));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  useEffect(() => {
    void load();
  }, [params.id]);

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!data) return <LoadingState />;

  const ngo = (data.ngo || {}) as Record<string, unknown>;
  const donation = data.donation as Record<string, unknown> | null;
  const activities = (data.activities || []) as Array<Record<string, unknown>>;

  return (
    <div className="space-y-4">
      <PageHeader title={String(ngo.name)} description={`Verification: ${String(ngo.verificationStatus)}`} />
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => ngoService.adminReview(params.id, { status: 'VERIFIED' }).then(() => { toast.success('NGO verified'); void load(); }).catch((err) => toast.error(getErrorMessage(err)))}>Verify</Button>
        <Button variant="outline" onClick={() => ngoService.adminReview(params.id, { status: 'REJECTED', notes: 'Application rejected' }).then(() => { toast.success('NGO rejected'); void load(); }).catch((err) => toast.error(getErrorMessage(err)))}>Reject</Button>
        <Button variant="outline" onClick={() => ngoService.adminReview(params.id, { status: 'SUSPENDED', notes: 'Organization suspended' }).then(() => { toast.success('NGO suspended'); void load(); }).catch((err) => toast.error(getErrorMessage(err)))}>Suspend</Button>
      </div>
      <Card>
        <CardHeader><CardTitle>Donation review</CardTitle></CardHeader>
        <CardContent className="space-y-2 text-sm">
          {donation ? (
            <>
              <p>{String(donation.bankName)} · {String(donation.accountTitle)}</p>
              <p>Status: {String(donation.reviewStatus)}</p>
              <Button size="sm" onClick={() => ngoService.adminReviewDonation(params.id, { status: 'APPROVED' }).then(() => { toast.success('Donation details approved'); void load(); }).catch((err) => toast.error(getErrorMessage(err)))}>Approve donation details</Button>
            </>
          ) : (
            <p className="text-muted">No donation details submitted.</p>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Activities</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {activities.map((item) => (
            <div key={String(item._id || item.id)} className="rounded-xl border border-border p-3">
              <p className="font-medium text-navy">{String(item.title)}</p>
              <p className="text-xs text-muted">{String(item.status)}</p>
              <Button
                className="mt-2"
                size="sm"
                onClick={() => ngoService.reviewActivity(String(item._id || item.id), { status: 'VERIFIED' }).then(() => { toast.success('Activity verified'); void load(); }).catch((err) => toast.error(getErrorMessage(err)))}
              >
                Verify activity
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
