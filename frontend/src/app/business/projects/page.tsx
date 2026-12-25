'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { ErrorState, LoadingState } from '@/components/shared/states';
import { PageHeader } from '@/components/shared/page-header';
import { FundingMeter, projectFunding } from '@/components/projects/funding-meter';
import { businessService } from '@/services/impact.service';
import { getErrorMessage } from '@/services/api';

export default function BusinessProjectsPage() {
  const [items, setItems] = useState<Array<Record<string, unknown>>>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const load = async () => {
    try { setItems((await businessService.projects({ limit: 24 })).data); } catch (err) { setError(getErrorMessage(err)); } finally { setLoading(false); }
  };
  useEffect(() => { void load(); }, []);
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (loading) return <LoadingState />;
  return (
    <div className="space-y-4">
      <PageHeader title="Explore NGO projects" description="Open a project to review the work, required fund, and current fund, then sponsor the remaining amount." />
      <div className="grid gap-4 md:grid-cols-2">
        {items.map((item) => {
          const ngo = (item.ngo || {}) as Record<string, unknown>;
          const funds = projectFunding(item);
          return (
            <Card key={String(item.id)}>
              <CardContent className="space-y-3">
                <p className="font-semibold text-navy">{String(item.title)}</p>
                <p className="text-sm text-muted">{String(ngo.name || 'NGO')} · {String(item.locationName)} · {String(item.status)}</p>
                <FundingMeter {...funds} />
                <Link href={`/business/projects/${String(item.id)}`} className="text-sm text-water">View project details</Link>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
