import Link from 'next/link';
import type { ReactNode } from 'react';
import { Droplets, MapPinned, ShieldCheck, Waves } from 'lucide-react';
import { Logo } from '@/components/brand/logo';

const HIGHLIGHTS = [
  { icon: Waves, title: 'Public water map', copy: 'Browse reports and rainfall context before you sign in.' },
  { icon: MapPinned, title: 'Located reports', copy: 'Citizens submit issues with a place, category, and optional photo.' },
  { icon: ShieldCheck, title: 'Role workspaces', copy: 'Every role uses the same Login page to open its workspace.' },
];

export function AuthShell({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#eef4f7] lg:grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
      <aside className="relative hidden overflow-hidden bg-navy-deep px-10 py-10 text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col xl:px-14 xl:py-12">
        <div className="pointer-events-none absolute -left-16 top-16 h-64 w-64 rounded-full bg-cyan/20 blur-3xl" />
        <div className="pointer-events-none absolute bottom-10 right-0 h-72 w-72 rounded-full bg-water/25 blur-3xl" />
        <div className="relative">
          <Logo />
        </div>
        <div className="relative my-auto max-w-lg py-12">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-cyan">{eyebrow}</p>
          <h2 className="mt-4 text-4xl font-semibold leading-tight xl:text-5xl">{title}</h2>
          <p className="mt-4 max-w-md text-sm leading-6 text-slate-200">{description}</p>
          <ul className="mt-10 space-y-4">
            {HIGHLIGHTS.map((item) => (
              <li key={item.title} className="flex gap-3 rounded-2xl border border-white/10 bg-white/5 p-4">
                <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-cyan">
                  <item.icon className="h-5 w-5" />
                </span>
                <span>
                  <span className="block text-sm font-semibold">{item.title}</span>
                  <span className="mt-1 block text-sm leading-5 text-slate-300">{item.copy}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative flex items-center gap-2 text-sm text-slate-300">
          <Droplets className="h-4 w-4 text-cyan" />
          Explore the map freely. Sign in when you want to report or manage work.
        </p>
      </aside>

      <main className="flex min-h-screen flex-col">
        <div className="flex items-center justify-between px-4 py-4 lg:hidden">
          <Logo />
          <Link href="/" className="text-sm font-medium text-water">
            Back to home
          </Link>
        </div>
        <div className="flex flex-1 items-center justify-center px-4 py-6 sm:px-8 lg:py-10">{children}</div>
      </main>
    </div>
  );
}
