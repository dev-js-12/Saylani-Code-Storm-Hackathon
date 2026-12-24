'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { PublicFooter, PublicHeader } from '@/components/layout/public-shell';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/states';
import { CATEGORIES, CATEGORY_LABELS } from '@/lib/constants';
import { impactService } from '@/services/impact.service';
import { ngoService } from '@/services/ngo.service';
import { getErrorMessage } from '@/services/api';

export default function SponsorshipHubPage() {
  const [projects, setProjects] = useState<Array<Record<string, unknown>>>([]);
  const [ngos, setNgos] = useState<Array<Record<string, unknown>>>([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [projectResult, directory] = await Promise.all([
        impactService.projects({ search: search || undefined, category: category || undefined, limit: 24 }),
        ngoService.publicList(),
      ]);
      setProjects(projectResult.data);
      setNgos(directory);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [category]);

  return (
    <div className="min-h-screen">
      <PublicHeader />
      <main className="mx-auto max-w-6xl px-4 py-10">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-water">Impact Hub</p>
        <h1 className="mt-2 text-3xl font-semibold text-navy">NGO projects and community support</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Explore published projects without signing in. Proposed sponsorships are not received funding.
        </p>
        <div className="mt-6 grid gap-3 md:grid-cols-[1fr_220px_auto]">
          <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search projects or areas" />
          <Select value={category} onChange={(event) => setCategory(event.target.value)}>
            <option value="">All issue types</option>
            {CATEGORIES.map((item) => (
              <option key={item} value={item}>{CATEGORY_LABELS[item]}</option>
            ))}
          </Select>
          <Button onClick={() => void load()}>Search</Button>
        </div>
        {loading ? <div className="mt-8"><LoadingState /></div> : null}
        {error ? <div className="mt-8"><ErrorState message={error} onRetry={load} /></div> : null}
        {!loading && !projects.length ? <div className="mt-8"><EmptyState title="No published projects" description="Approved NGO projects will appear here." /></div> : null}
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {projects.map((project) => {
            const funding = (project.funding || {}) as Record<string, number>;
            const ngo = (project.ngo || {}) as Record<string, unknown>;
            return (
              <Card key={String(project.id)}>
                <CardContent className="space-y-3">
                  <h2 className="font-semibold text-navy">{String(project.title)}</h2>
                  <p className="text-sm text-muted">{String(ngo.name || 'NGO')} · {String(project.locationName)}</p>
                  <p className="text-sm text-muted">{String(project.description)}</p>
                  <p className="text-xs text-muted">Budget {Number(project.budgetPkr).toLocaleString()} PKR · Verified received {Number(funding.receivedVerified || 0).toLocaleString()} PKR</p>
                  <Button asChild size="sm"><Link href={`/sponsorship/projects/${String(project.id)}`}>View project</Link></Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
        <h2 className="mt-12 text-2xl font-semibold text-navy">Organization directory</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {ngos.map((ngo) => (
            <Link key={String(ngo.slug)} href={`/ngos/${String(ngo.slug)}`} className="rounded-2xl border border-border bg-white p-4">
              {ngo.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={String(ngo.logoUrl)} alt="" className="mb-3 h-12 max-w-32 object-contain" />
              ) : (
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-navy text-sm font-semibold text-white">{String(ngo.initials || String(ngo.name).slice(0, 2))}</div>
              )}
              <p className="font-medium text-navy">{String(ngo.name)}</p>
              <p className="mt-1 line-clamp-2 text-xs text-muted">{String(ngo.description || '')}</p>
              <p className="mt-1 text-xs text-muted">{ngo.verificationStatus === 'VERIFIED' ? 'Verified record' : 'Directory listing · not verified'}</p>
            </Link>
          ))}
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
