'use client';

import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ErrorState, LoadingState } from '@/components/shared/states';
import { PageHeader } from '@/components/shared/page-header';
import { adminImpactService } from '@/services/impact.service';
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
  const work = (data.work || {}) as { projects?: Array<Record<string, unknown>>; reports?: Array<Record<string, unknown>> };
  const areas = Array.isArray(ngo.serviceAreas) ? ngo.serviceAreas.join(', ') : '';
  const categories = Array.isArray(ngo.supportedCategories) ? ngo.supportedCategories.join(', ') : '';

  return (
    <div className="space-y-4">
      <PageHeader title={String(ngo.name)} description={`Verification: ${String(ngo.verificationStatus)}`} />
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => ngoService.adminReview(params.id, { status: 'VERIFIED' }).then(() => { toast.success('NGO verified'); void load(); }).catch((err) => toast.error(getErrorMessage(err)))}>Verify</Button>
        <Button variant="outline" onClick={() => ngoService.adminReview(params.id, { status: 'REJECTED', notes: 'Application rejected' }).then(() => { toast.success('NGO rejected'); void load(); }).catch((err) => toast.error(getErrorMessage(err)))}>Reject</Button>
        <Button variant="outline" onClick={() => ngoService.adminReview(params.id, { status: 'SUSPENDED', notes: 'Organization suspended' }).then(() => { toast.success('NGO suspended'); void load(); }).catch((err) => toast.error(getErrorMessage(err)))}>Suspend</Button>
      </div>
      <Card>
        <CardHeader><CardTitle>Submitted verification details</CardTitle></CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p>Contact: {String(ngo.contactEmail || '')} · {String(ngo.phone || 'No phone')}</p>
          <p>Address: {String(ngo.address || 'Not provided')}</p>
          <p>Website: {String(ngo.website || 'Not provided')}</p>
          <p>Service areas: {areas || 'Not provided'}</p>
          <p>Supported issues: {categories || 'Not provided'}</p>
          <p className="whitespace-pre-wrap">{String(ngo.description || 'No description submitted.')}</p>
          <p className="whitespace-pre-wrap">{String(ngo.mission || 'No mission submitted.')}</p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Issues this organization is working on</CardTitle></CardHeader>
        <CardContent className="space-y-2 text-sm">
          {!(work.reports || []).length ? <p className="text-muted">No accepted issues yet.</p> : null}
          {(work.reports || []).map((report) => (
            <p key={String(report.id)}>{String(report.referenceCode || '')} · {String(report.title)} · {String(report.status)} · {String(report.reportStatus || '')}</p>
          ))}
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Projects</CardTitle></CardHeader>
        <CardContent className="space-y-3 text-sm">
          {!(work.projects || []).length ? <p className="text-muted">No projects yet.</p> : null}
          {(work.projects || []).map((project) => (
            <div key={String(project.id)} className="rounded-xl border border-border p-3">
              <p className="font-medium text-navy">{String(project.title)}</p>
              <p className="text-muted">{String(project.status)} · {String(project.locationName || '')} · Budget {Number(project.budgetPkr || 0).toLocaleString()} PKR</p>
              {project.status === 'PENDING_APPROVAL' ? (
                <div className="mt-2 flex gap-2">
                  <Button size="sm" onClick={() => adminImpactService.reviewProject(String(project.id), { status: 'PUBLISHED' }).then(() => { toast.success('Project published'); void load(); }).catch((err) => toast.error(getErrorMessage(err)))}>Publish</Button>
                  <Button size="sm" variant="outline" onClick={() => adminImpactService.reviewProject(String(project.id), { status: 'REJECTED', notes: 'Needs revision' }).then(() => { toast.success('Project sent back'); void load(); }).catch((err) => toast.error(getErrorMessage(err)))}>Reject</Button>
                </div>
              ) : null}
            </div>
          ))}
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Donation details</CardTitle></CardHeader>
        <CardContent className="space-y-2 text-sm">
          {donation ? (
            <>
              <p>{String(donation.bankName)} · {String(donation.accountTitle)}</p>
              <p>Status: {String(donation.reviewStatus)}</p>
              {String(donation.reviewStatus) !== 'APPROVED' ? (
                <Button size="sm" onClick={() => ngoService.adminReviewDonation(params.id, { status: 'APPROVED' }).then(() => { toast.success('Donation details approved'); void load(); }).catch((err) => toast.error(getErrorMessage(err)))}>Approve donation details</Button>
              ) : null}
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
