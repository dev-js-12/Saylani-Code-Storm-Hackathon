import Link from 'next/link';
import { Droplets } from 'lucide-react';

export function Logo({ compact = false, href = '/' }: { compact?: boolean; href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2.5">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy text-cyan shadow-sm">
        <Droplets className="h-5 w-5" />
      </span>
      {!compact ? (
        <span className="leading-tight">
          <span className="block text-sm font-semibold tracking-wide text-current">WaterWatch AI</span>
          <span className="block text-[11px] uppercase tracking-[0.16em] opacity-80">Civic water intelligence</span>
        </span>
      ) : null}
    </Link>
  );
}
