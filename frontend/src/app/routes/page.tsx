'use client';

import { PublicFooter, PublicHeader } from '@/components/layout/public-shell';
import { RouteGuidance } from '@/components/routes/route-guidance';

export default function RoutesPage() {
  return (
    <div className="min-h-screen">
      <PublicHeader />
      <main className="mx-auto max-w-5xl px-4 py-10">
        <RouteGuidance />
      </main>
      <PublicFooter />
    </div>
  );
}
