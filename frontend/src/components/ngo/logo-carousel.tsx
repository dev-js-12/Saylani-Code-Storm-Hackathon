'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ngoService } from '@/services/ngo.service';

export function NgoLogoCarousel() {
  const [items, setItems] = useState<Array<{ slug: string; name: string; logoUrl?: string | null }>>([]);

  useEffect(() => {
    ngoService
      .publicList()
      .then((data) =>
        setItems(
          data.map((item) => ({
            slug: String(item.slug),
            name: String(item.name),
            logoUrl: (item.logoUrl as string | null) ?? null,
          }))
        )
      )
      .catch(() => setItems([]));
  }, []);

  if (!items.length) {
    return (
      <div className="rounded-3xl border border-dashed border-border bg-white p-6 text-sm text-muted">
        Organizations will appear here from the live directory.
      </div>
    );
  }

  const loop = [...items, ...items];
  return (
    <div className="overflow-hidden rounded-3xl border border-border bg-slate-50 py-5">
      <div className="flex w-max animate-[scroll_32s_linear_infinite] gap-5 px-4 hover:[animation-play-state:paused]">
        {loop.map((item, index) => (
          <Link
            key={`${item.slug}-${index}`}
            href={`/ngos/${item.slug}`}
            className="flex h-24 w-52 shrink-0 flex-col items-center justify-center gap-2 rounded-2xl border border-border bg-white px-4 shadow-sm"
          >
            {item.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={item.logoUrl} alt={`${item.name} logo`} className="max-h-12 max-w-36 object-contain" />
            ) : (
              <span className="text-sm font-medium text-navy">{item.name}</span>
            )}
            <span className="line-clamp-1 text-center text-[11px] font-medium text-muted">{item.name}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
