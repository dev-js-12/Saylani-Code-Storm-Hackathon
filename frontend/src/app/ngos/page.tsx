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
import { getErrorMessage } from '@/services/api';
import { ngoService } from '@/services/ngo.service';

export default function NgosPage() {
  const [items, setItems] = useState<Array<Record<string, unknown>>>([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setItems(await ngoService.publicList({ search: search || undefined, category: category || undefined }));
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
        <h1 className="text-3xl font-semibold text-navy">NGO directory</h1>
        <p className="mt-2 text-sm text-muted">Verified organizations and directory listings are labeled separately so visitors can review each profile before contacting them.</p>
        <div className="mt-6 grid gap-3 md:grid-cols-[1fr_220px_auto]">
          <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search organizations" />
          <Select value={category} onChange={(event) => setCategory(event.target.value)}>
            <option value="">All categories</option>
            {CATEGORIES.map((item) => (
              <option key={item} value={item}>{CATEGORY_LABELS[item]}</option>
            ))}
          </Select>
          <Button onClick={() => void load()}>Search</Button>
        </div>
        <div className="mt-8">
          {loading ? <LoadingState /> : null}
          {error ? <ErrorState message={error} onRetry={load} /> : null}
          {!loading && !items.length ? <EmptyState title="No verified NGOs yet" description="Organizations appear after an administrator verifies them." /> : null}
          <div className="grid gap-4 md:grid-cols-2">
            {items.map((item) => (
              <Card key={String(item.slug)}>
                <CardContent className="space-y-3">
                  <div className="flex items-center gap-3">
                    {item.logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={String(item.logoUrl)} alt="" className="h-12 w-12 rounded-xl object-cover" />
                    ) : (
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-navy text-white">{String(item.name).slice(0, 1)}</div>
                    )}
                    <div>
                      <p className="font-semibold text-navy">{String(item.name)}</p>
                      <p className="text-xs text-teal">
                        {item.verificationStatus === 'VERIFIED' ? 'Verified' : 'Directory listing · not verified'}
                      </p>
                    </div>
                  </div>
                  <p className="text-sm text-muted">{String(item.description || 'No public description yet.')}</p>
                  <p className="text-xs text-muted">Completed activities: {String(item.completedActivities ?? 0)} · Ongoing: {String(item.ongoingActivities ?? 0)}</p>
                  <Button asChild size="sm">
                    <Link href={`/ngos/${String(item.slug)}`}>View profile</Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
