'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { ErrorState, LoadingState } from '@/components/shared/states';
import { PageHeader } from '@/components/shared/page-header';
import { FundingMeter, projectFunding } from '@/components/projects/funding-meter';
import { businessService } from '@/services/impact.service';
import { getErrorMessage } from '@/services/api';

const HARDCODED_SPONSOR_NOTE = 'Business sponsorship recorded from the WaterWatch dashboard.';

export default function BusinessProjectDetailPage() {
  const params = useParams<{ id: string }>();
  const [project, setProject] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const data = await businessService.project(params.id);
      setProject(data);
      setAmount(String(projectFunding(data).remainingPkr || 0));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  useEffect(() => {
    void load();
  }, [params.id]);

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!project) return <LoadingState />;

  const ngo = (project.ngo || {}) as Record<string, unknown>;
  const funds = projectFunding(project);
  const needsSponsor = funds.remainingPkr > 0;

  return (
    <div className="space-y-4">
      <PageHeader
        title={String(project.title)}
        description={`${String(ngo.name || 'NGO')} · ${String(project.locationName)} · ${String(project.status)}`}
        actions={<Button asChild variant="outline"><Link href="/business/projects">Back to projects</Link></Button>}
      />
      {(project.imageUrls as string[] | undefined)?.[0] ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={(project.imageUrls as string[])[0]} alt="" className="h-56 w-full rounded-3xl object-cover" />
      ) : null}
      <Card>
        <CardContent className="space-y-3 text-sm text-muted">
          <p>{String(project.description)}</p>
          <p><strong className="text-navy">Problem:</strong> {String(project.problem)}</p>
          <p><strong className="text-navy">Proposed solution:</strong> {String(project.solution)}</p>
          <p><strong className="text-navy">Expected impact:</strong> {String(project.expectedImpact)}</p>
          <FundingMeter {...funds} />
          <p>Timeline: {String(project.timeline)} · Work progress {String(project.progress)}%</p>
        </CardContent>
      </Card>
      {needsSponsor ? (
        <Button onClick={() => setOpen(true)}>Sponsor</Button>
      ) : (
        <p className="text-sm font-medium text-teal">This project is fully funded.</p>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title="Sponsor this project">
          <div className="space-y-3">
            <p className="text-sm text-muted">
              Add funds for {String(project.title)}. The remaining amount is prefilled so you can complete the project budget in one step.
            </p>
            <FundingMeter {...funds} />
            <Input type="number" min={1} max={funds.remainingPkr} value={amount} onChange={(event) => setAmount(event.target.value)} />
            <Button
              disabled={saving}
              onClick={async () => {
                setSaving(true);
                try {
                  await businessService.offer({
                    projectId: String(project.id),
                    amountProposed: Number(amount),
                    message: HARDCODED_SPONSOR_NOTE,
                  });
                  toast.success('Funds added and the organization was notified');
                  setOpen(false);
                  await load();
                } catch (err) {
                  toast.error(getErrorMessage(err));
                } finally {
                  setSaving(false);
                }
              }}
            >
              {saving ? 'Adding funds…' : 'Add funds'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
