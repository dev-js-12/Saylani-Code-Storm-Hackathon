'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/states';
import { PageHeader } from '@/components/shared/page-header';
import { getErrorMessage } from '@/services/api';
import { ngoService } from '@/services/ngo.service';

type NgoWork = {
  projects?: Array<Record<string, unknown>>;
  reports?: Array<Record<string, unknown>>;
};

function ngoId(item: Record<string, unknown>) {
  return String(item._id || item.id);
}

function VerificationDetails({ ngo }: { ngo: Record<string, unknown> }) {
  const user = (ngo.userId || {}) as Record<string, unknown>;
  const areas = Array.isArray(ngo.serviceAreas) ? ngo.serviceAreas.join(', ') : '';
  const categories = Array.isArray(ngo.supportedCategories) ? ngo.supportedCategories.join(', ') : '';
  return (
    <div className="space-y-2 text-sm">
      {ngo.logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={String(ngo.logoUrl)} alt="" className="h-16 w-16 rounded-2xl object-cover" />
      ) : null}
      <p><span className="font-medium text-navy">Organization:</span> {String(ngo.name || '')}</p>
      <p><span className="font-medium text-navy">Contact:</span> {String(ngo.contactEmail || user.email || '')} · {String(ngo.phone || user.phone || 'No phone')}</p>
      <p><span className="font-medium text-navy">Address:</span> {String(ngo.address || 'Not provided')}</p>
      <p><span className="font-medium text-navy">Website:</span> {String(ngo.website || 'Not provided')}</p>
      <p><span className="font-medium text-navy">Service areas:</span> {areas || 'Not provided'}</p>
      <p><span className="font-medium text-navy">Supported issues:</span> {categories || 'Not provided'}</p>
      <p className="whitespace-pre-wrap"><span className="font-medium text-navy">Description:</span> {String(ngo.description || 'Not provided')}</p>
      <p className="whitespace-pre-wrap"><span className="font-medium text-navy">Mission:</span> {String(ngo.mission || 'Not provided')}</p>
    </div>
  );
}

export default function AdminNgosPage() {
  const [items, setItems] = useState<Array<Record<string, unknown>>>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [verifyOpen, setVerifyOpen] = useState(false);
  const [review, setReview] = useState<Record<string, unknown> | null>(null);
  const [reviewLoading, setReviewLoading] = useState(false);

  const load = async () => {
    try {
      const result = await ngoService.adminList({ limit: 50 });
      setItems(result.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const pending = useMemo(
    () => items.filter((item) => String(item.verificationStatus) === 'PENDING'),
    [items]
  );

  const openReview = async (id: string) => {
    setReviewLoading(true);
    try {
      const data = await ngoService.adminGet(id);
      setReview((data.ngo || data) as Record<string, unknown>);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setReviewLoading(false);
    }
  };

  const reviewNgo = async (id: string, status: 'VERIFIED' | 'REJECTED') => {
    try {
      await ngoService.adminReview(id, { status, notes: status === 'VERIFIED' ? 'Organization verified after reviewing submitted details' : 'Application rejected after review' });
      toast.success(status === 'VERIFIED' ? 'NGO verified' : 'NGO rejected');
      setReview(null);
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-4">
      <PageHeader
        title="NGO management"
        description="Verify organizations, review the details they submitted, and see which issues and projects each NGO is working on."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setVerifyOpen(true)}>Verify NGO</Button>
            <Button asChild variant="outline"><Link href="/admin/ngos/invitations">Invitations</Link></Button>
            <Button asChild><Link href="/admin/ngos/invite">Invite NGO</Link></Button>
          </div>
        }
      />
      {!items.length ? <EmptyState title="No NGOs registered" description="Create an invitation to onboard the first organization." /> : null}
      {items.map((item) => {
        const work = (item.work || {}) as NgoWork;
        const reports = work.reports || [];
        const projects = work.projects || [];
        return (
          <Card key={ngoId(item)}>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-navy">{String(item.name)}</p>
                  <p className="text-sm text-muted">{String(item.verificationStatus)}</p>
                </div>
                <Button asChild size="sm" variant="outline"><Link href={`/admin/ngos/${ngoId(item)}`}>Open organization</Link></Button>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <div className="rounded-xl border border-border p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted">Working on issues</p>
                  {!reports.length ? <p className="mt-2 text-sm text-muted">No accepted issues yet.</p> : reports.map((report) => (
                    <p key={String(report.id)} className="mt-2 text-sm text-navy">
                      {String(report.referenceCode || report.title)} · {String(report.status)} · {String(report.title)}
                    </p>
                  ))}
                </div>
                <div className="rounded-xl border border-border p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted">Projects</p>
                  {!projects.length ? <p className="mt-2 text-sm text-muted">No projects yet.</p> : projects.map((project) => (
                    <p key={String(project.id)} className="mt-2 text-sm text-navy">
                      {String(project.title)} · {String(project.status)} · {String(project.locationName || '')}
                    </p>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}

      <Dialog open={verifyOpen} onOpenChange={setVerifyOpen}>
        <DialogContent title="NGO verification requests">
          {!pending.length ? <p className="text-sm text-muted">No organizations are waiting for verification.</p> : null}
          <div className="space-y-3">
            {pending.map((item) => (
              <div key={ngoId(item)} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border p-3">
                <div>
                  <p className="font-medium text-navy">{String(item.name)}</p>
                  <p className="text-xs text-muted">{String(item.contactEmail || '')} · {String(item.verificationStatus)}</p>
                </div>
                <Button size="sm" onClick={() => void openReview(ngoId(item))}>Review</Button>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(review) || reviewLoading} onOpenChange={(open) => { if (!open) setReview(null); }}>
        <DialogContent title="Verification details">
          {reviewLoading && !review ? <LoadingState /> : null}
          {review ? (
            <div className="space-y-4">
              <VerificationDetails ngo={review} />
              <div className="flex flex-wrap gap-2">
                <Button onClick={() => void reviewNgo(ngoId(review), 'VERIFIED')}>Verify NGO</Button>
                <Button variant="outline" onClick={() => void reviewNgo(ngoId(review), 'REJECTED')}>Reject</Button>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
