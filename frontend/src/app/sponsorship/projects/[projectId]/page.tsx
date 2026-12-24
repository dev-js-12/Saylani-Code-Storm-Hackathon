'use client';

import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { PublicFooter, PublicHeader } from '@/components/layout/public-shell';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { ErrorState, LoadingState } from '@/components/shared/states';
import { impactService, businessService } from '@/services/impact.service';
import { getErrorMessage } from '@/services/api';
import { useAuthStore } from '@/store/auth';

export default function ProjectDetailPage() {
  const params = useParams<{ projectId: string }>();
  const user = useAuthStore((state) => state.user);
  const [project, setProject] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [amount, setAmount] = useState('50000');
  const [message, setMessage] = useState('We would like to discuss supporting this published project.');

  const load = async () => {
    try {
      setProject(await impactService.project(params.projectId));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  useEffect(() => {
    void load();
  }, [params.projectId]);

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!project) return <LoadingState />;
  const funding = (project.funding || {}) as Record<string, number>;
  const ngo = (project.ngo || {}) as Record<string, unknown>;
  const sponsors = (project.sponsors || []) as Array<Record<string, unknown>>;

  return (
    <div className="min-h-screen">
      <PublicHeader />
      <main className="mx-auto max-w-4xl space-y-6 px-4 py-10">
        <div className="flex items-center gap-2">
          <h1 className="text-3xl font-semibold text-navy">{String(project.title)}</h1>
        </div>
        <p className="text-sm text-muted">{String(ngo.name)} · {String(ngo.verificationStatus)} · {String(project.locationName)}</p>
        {(project.imageUrls as string[] | undefined)?.[0] ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={(project.imageUrls as string[])[0]} alt="" className="h-56 w-full rounded-3xl object-cover" />
        ) : null}
        <Card><CardContent className="space-y-3 text-sm text-muted">
          <p>{String(project.description)}</p>
          <p><strong className="text-navy">Problem:</strong> {String(project.problem)}</p>
          <p><strong className="text-navy">Proposed solution:</strong> {String(project.solution)}</p>
          <p>Budget {Number(project.budgetPkr).toLocaleString()} PKR</p>
          <p>Proposed {Number(funding.proposed || 0).toLocaleString()} · Committed {Number(funding.committed || 0).toLocaleString()} · Verified received {Number(funding.receivedVerified || 0).toLocaleString()} · Remaining {Number(project.remainingBudget || 0).toLocaleString()}</p>
          <p>Timeline: {String(project.timeline)} · Progress {String(project.progress)}%</p>
          {(project.updates as Array<Record<string, unknown>> | undefined)?.map((update) => (
            <p key={String(update.note)}>{String(update.note)}</p>
          ))}
        </CardContent></Card>
        {sponsors.length ? (
          <Card><CardContent>
            <p className="font-medium text-navy">Approved sponsor recognition</p>
            {sponsors.map((item) => <p key={String(item.slug)} className="text-sm text-muted">{String(item.name)}</p>)}
          </CardContent></Card>
        ) : null}
        {user?.role === 'BUSINESS' ? (
          <Card><CardContent className="space-y-3">
            <p className="font-medium text-navy">Submit a sponsorship offer</p>
            <Input value={amount} onChange={(event) => setAmount(event.target.value)} type="number" />
            <Textarea value={message} onChange={(event) => setMessage(event.target.value)} />
            <Button onClick={async () => {
              try {
                await businessService.offer({ projectId: String(project.id), amountProposed: Number(amount), message });
                toast.success('Sponsorship offer submitted');
              } catch (err) {
                toast.error(getErrorMessage(err));
              }
            }}>Send offer</Button>
          </CardContent></Card>
        ) : (
          <p className="text-sm text-muted">Business accounts can submit a sponsorship offer from this page after signing in.</p>
        )}
      </main>
      <PublicFooter />
    </div>
  );
}
