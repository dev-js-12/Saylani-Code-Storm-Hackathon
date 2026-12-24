'use client';

import { PublicFooter, PublicHeader } from '@/components/layout/public-shell';
import PublicMapLoader from '@/components/maps/public-map-loader';

export default function PublicMapPage() {
  return (
    <div className="min-h-screen">
      <PublicHeader />
      <main className="mx-auto max-w-6xl px-4 py-10">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-water">Public map</p>
        <h1 className="mt-2 text-3xl font-semibold text-navy">Karachi water and rain intelligence</h1>
        <p className="mt-2 max-w-3xl text-sm text-muted">
          Explore anonymized public reports without signing in. Rainfall context is shown separately from confirmed citizen reports.
        </p>
        <div className="mt-8">
          <PublicMapLoader />
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
