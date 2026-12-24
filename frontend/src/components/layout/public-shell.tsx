'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { Logo } from '@/components/brand/logo';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const LINKS = [
  { href: '/', label: 'Home' },
  { href: '/map', label: 'Map' },
  { href: '/citizen/report/new', label: 'Report' },
  { href: '/sponsorship', label: 'Projects' },
  { href: '/tankers', label: 'Tankers' },
  { href: '/about', label: 'About' },
];

export function PublicHeader() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-navy-deep/95 text-white backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center gap-6 px-4 py-3">
        <Logo href="/" />
        <nav className="hidden min-w-0 flex-1 items-center justify-center gap-1 text-sm text-slate-200 lg:flex">
          {LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'rounded-full px-3 py-1.5 transition hover:bg-white/10 hover:text-white',
                pathname === item.href ? 'bg-white/10 text-white' : ''
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto hidden shrink-0 items-center gap-2 lg:flex">
          <Button asChild variant="ghost" className="text-white hover:bg-white/10">
            <Link href="/login">Login</Link>
          </Button>
          <Button asChild variant="secondary">
            <Link href="/register">Register as citizen</Link>
          </Button>
        </div>
        <button className="ml-auto lg:hidden" onClick={() => setOpen((value) => !value)} aria-label="Toggle navigation">
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>
      {open ? (
        <div className="space-y-3 border-t border-white/10 px-4 py-4 lg:hidden">
          {LINKS.map((item) => (
            <Link key={item.href} href={item.href} className="block text-sm" onClick={() => setOpen(false)}>
              {item.label}
            </Link>
          ))}
          <div className="flex flex-wrap gap-2 pt-2">
            <Button asChild size="sm" variant="outline" className="border-white/20 bg-transparent text-white">
              <Link href="/login">Login</Link>
            </Button>
            <Button asChild size="sm" variant="secondary">
              <Link href="/register">Register as citizen</Link>
            </Button>
          </div>
        </div>
      ) : null}
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="border-t border-white/10 bg-navy-deep text-white">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 md:grid-cols-4">
        <div className="md:col-span-2">
          <p className="text-lg font-semibold">WaterWatch AI</p>
          <p className="mt-2 max-w-md text-sm text-slate-300">
            Civic water and rain intelligence for Karachi. Explore publicly. Sign in only to report, track, sponsor, or manage operations.
          </p>
        </div>
        <div className="text-sm text-slate-300">
          <p className="font-semibold text-white">Explore</p>
          <div className="mt-2 flex flex-col gap-1">
            <Link href="/">Home</Link>
            <Link href="/map">Public map</Link>
            <Link href="/sponsorship">NGO projects</Link>
            <Link href="/tankers">Water tankers</Link>
            <Link href="/funding">Funding</Link>
            <Link href="/routes">Route guidance</Link>
            <Link href="/about">About</Link>
          </div>
        </div>
        <div className="text-sm text-slate-300">
          <p className="font-semibold text-white">Important</p>
          <p className="mt-2">
            This platform does not dispatch emergency services. Rain forecasts are not confirmed flood predictions. Sponsorships are recorded, not paid, through WaterWatch.
          </p>
        </div>
      </div>
    </footer>
  );
}
