'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { PublicFooter, PublicHeader } from '@/components/layout/public-shell';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState, LoadingState } from '@/components/shared/states';
import { ngoService } from '@/services/ngo.service';

type FundingItem = {
  slug: string;
  name: string;
  logoUrl?: string | null;
  description?: string | null;
  donation?: {
    bankName?: string;
    accountTitle?: string;
    accountNumber?: string;
    iban?: string | null;
    instructions?: string | null;
  } | null;
};

export default function FundingPage() {
  const [items, setItems] = useState<FundingItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    ngoService
      .publicList()
      .then(async (data) => {
        const funded = data.filter((item) => item.hasDonationDetails);
        const profiles = await Promise.all(
          funded.map(async (item) => {
            const profile = await ngoService.publicProfile(String(item.slug));
            return {
              slug: String(item.slug),
              name: String(item.name),
              logoUrl: (item.logoUrl as string | null) ?? null,
              description: (item.description as string | null) ?? null,
              donation: (profile.donation as FundingItem['donation']) ?? null,
            };
          })
        );
        setItems(profiles.filter((item) => item.donation));
      })
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen">
      <PublicHeader />
      <main className="mx-auto max-w-5xl px-4 py-10">
        <h1 className="text-3xl font-semibold text-navy">Support verified organizations</h1>
        <p className="mt-2 max-w-3xl text-sm text-muted">
          WaterWatch AI does not process donations. Approved bank details are published by verified NGOs so citizens can give directly and verify the organization first.
        </p>
        <div className="mt-8 space-y-4">
          {loading ? <LoadingState /> : null}
          {!loading && !items.length ? (
            <EmptyState title="No approved donation details yet" description="Verified NGOs can publish bank details after administrator approval." />
          ) : null}
          {items.map((item) => (
            <Card key={item.slug}>
              <CardContent className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {item.logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.logoUrl} alt="" className="h-12 w-12 rounded-xl object-contain" />
                    ) : null}
                    <div>
                      <p className="font-semibold text-navy">{item.name}</p>
                      <p className="text-sm text-muted">{item.description || 'Verified organization'}</p>
                    </div>
                  </div>
                  <Button asChild size="sm">
                    <Link href={`/ngos/${item.slug}`}>View organization</Link>
                  </Button>
                </div>
                {item.donation ? (
                  <div className="grid gap-2 rounded-2xl bg-slate-50 p-4 text-sm text-navy md:grid-cols-2">
                    <p><span className="text-muted">Bank:</span> {item.donation.bankName}</p>
                    <p><span className="text-muted">Account title:</span> {item.donation.accountTitle}</p>
                    <p><span className="text-muted">Account number:</span> {item.donation.accountNumber}</p>
                    <p><span className="text-muted">IBAN:</span> {item.donation.iban || '—'}</p>
                    {item.donation.instructions ? <p className="md:col-span-2 text-muted">{item.donation.instructions}</p> : null}
                  </div>
                ) : null}
              </CardContent>
            </Card>
          ))}
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
