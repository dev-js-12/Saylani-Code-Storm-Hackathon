'use client';

import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { PublicFooter, PublicHeader } from '@/components/layout/public-shell';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ErrorState, LoadingState } from '@/components/shared/states';
import { getErrorMessage } from '@/services/api';
import { ngoService } from '@/services/ngo.service';

export default function NgoProfilePage() {
  const params = useParams<{ slug: string }>();
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      setData(await ngoService.publicProfile(params.slug));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  useEffect(() => {
    void load();
  }, [params.slug]);

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!data) return <LoadingState />;

  const donation = data.donation as Record<string, unknown> | null;
  const activities = (data.activities as Array<Record<string, unknown>>) || [];

  return (
    <div className="min-h-screen">
      <PublicHeader />
      <main className="mx-auto max-w-5xl space-y-6 px-4 py-10">
        <div className="flex items-center gap-4">
          {data.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={String(data.logoUrl)} alt="" className="h-16 w-16 rounded-2xl object-cover" />
          ) : null}
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-teal">Verified NGO</p>
            <h1 className="text-3xl font-semibold text-navy">{String(data.name)}</h1>
          </div>
        </div>
        <Card>
          <CardHeader><CardTitle>Organization</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm text-muted">
            <p>{String(data.description || 'No public description yet.')}</p>
            <p>Mission: {String(data.mission || 'Not published')}</p>
            <p>Service areas: {Array.isArray(data.serviceAreas) ? data.serviceAreas.join(', ') : 'Not published'}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Activities</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {!activities.length ? <p className="text-sm text-muted">No public activities have been published yet.</p> : null}
            {activities.map((item) => (
              <div key={String(item.id)} className="rounded-xl border border-border p-3">
                <p className="font-medium text-navy">{String(item.title)}</p>
                <p className="text-sm text-muted">{String(item.description)}</p>
                <p className="mt-1 text-xs text-muted">{String(item.status)} · {String(item.progress)}%</p>
              </div>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Donation information</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm">
            {donation ? (
              <>
                <p>Bank: {String(donation.bankName)}</p>
                <p>Account title: {String(donation.accountTitle)}</p>
                <p>Account number: {String(donation.accountNumber)}</p>
                {donation.iban ? <p>IBAN: {String(donation.iban)}</p> : null}
                <p className="rounded-xl bg-amber-50 p-3 text-amber-950">{String(donation.notice)}</p>
              </>
            ) : (
              <p className="text-muted">This organization has not published approved donation details.</p>
            )}
          </CardContent>
        </Card>
      </main>
      <PublicFooter />
    </div>
  );
}
