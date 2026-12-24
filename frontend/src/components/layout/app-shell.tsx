'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  BarChart3,
  Bell,
  Building2,
  ClipboardList,
  Home,
  LayoutDashboard,
  LogOut,
  Map,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  PlusCircle,
  Settings,
  Truck,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import { Logo } from '@/components/brand/logo';
import { Button } from '@/components/ui/button';
import { ROLE_HOME } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { notificationsService } from '@/services/notifications.service';
import { useAuthStore } from '@/store/auth';
import type { UserRole } from '@/types/api';

const NAV: Record<UserRole, Array<{ href: string; label: string; icon: typeof LayoutDashboard }>> = {
  CITIZEN: [
    { href: '/', label: 'Home', icon: Home },
    { href: '/citizen/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/citizen/report/new', label: 'New report', icon: PlusCircle },
    { href: '/citizen/reports', label: 'My reports', icon: ClipboardList },
    { href: '/citizen/tankers', label: 'Tanker booking', icon: Truck },
    { href: '/routes', label: 'Route guidance', icon: Map },
    { href: '/citizen/notifications', label: 'Notifications', icon: Bell },
    { href: '/citizen/settings', label: 'Rain alerts', icon: Settings },
    { href: '/citizen/profile', label: 'Profile', icon: UserRound },
  ],
  ADMIN: [
    { href: '/', label: 'Home', icon: Home },
    { href: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/admin/reports', label: 'Reports', icon: ClipboardList },
    { href: '/admin/map', label: 'Operations map', icon: Map },
    { href: '/admin/workers', label: 'Workers', icon: Users },
    { href: '/admin/ngos', label: 'NGOs', icon: Building2 },
    { href: '/admin/projects', label: 'NGO projects', icon: ClipboardList },
    { href: '/admin/sponsorships', label: 'Sponsorships', icon: BarChart3 },
    { href: '/admin/tankers', label: 'Tanker providers', icon: Truck },
    { href: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
    { href: '/admin/notifications', label: 'Notifications', icon: Bell },
    { href: '/admin/profile', label: 'Profile', icon: UserRound },
  ],
  FIELD_WORKER: [
    { href: '/', label: 'Home', icon: Home },
    { href: '/field-worker/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/field-worker/assignments', label: 'Assignments', icon: ClipboardList },
    { href: '/field-worker/profile', label: 'Profile', icon: UserRound },
  ],
  NGO: [
    { href: '/', label: 'Home', icon: Home },
    { href: '/ngo/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/ngo/available-reports', label: 'Available reports', icon: ClipboardList },
    { href: '/ngo/assigned-reports', label: 'Assigned reports', icon: Map },
    { href: '/ngo/projects', label: 'Projects', icon: Building2 },
    { href: '/ngo/sponsorships', label: 'Sponsorships', icon: BarChart3 },
    { href: '/ngo/activities', label: 'Activities', icon: BarChart3 },
    { href: '/ngo/organization', label: 'Organization', icon: Building2 },
    { href: '/ngo/bank-details', label: 'Donation details', icon: Settings },
    { href: '/ngo/notifications', label: 'Notifications', icon: Bell },
    { href: '/ngo/settings', label: 'Settings', icon: Settings },
    { href: '/ngo/profile', label: 'Profile', icon: UserRound },
  ],
  BUSINESS: [
    { href: '/', label: 'Home', icon: Home },
    { href: '/business/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/business/projects', label: 'Explore projects', icon: Building2 },
    { href: '/business/sponsorships', label: 'My sponsorships', icon: ClipboardList },
    { href: '/business/recognition', label: 'Recognition', icon: BarChart3 },
    { href: '/business/notifications', label: 'Notifications', icon: Bell },
    { href: '/business/profile', label: 'Profile', icon: UserRound },
  ],
  TANKER_PROVIDER: [
    { href: '/', label: 'Home', icon: Home },
    { href: '/tanker/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/tanker/vehicles', label: 'Tankers', icon: Truck },
    { href: '/tanker/bookings', label: 'Bookings', icon: ClipboardList },
    { href: '/tanker/notifications', label: 'Notifications', icon: Bell },
    { href: '/tanker/profile', label: 'Profile', icon: UserRound },
  ],
};

export function AppShell({
  role,
  children,
}: {
  role: UserRole;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [unread, setUnread] = useState(0);
  const items = NAV[role];

  useEffect(() => {
    notificationsService
      .list()
      .then((data) => setUnread(data.unread))
      .catch(() => setUnread(0));
  }, [pathname]);

  const notificationsHref =
    role === 'CITIZEN'
      ? '/citizen/notifications'
      : role === 'ADMIN'
        ? '/admin/notifications'
        : role === 'NGO'
          ? '/ngo/notifications'
          : role === 'BUSINESS'
            ? '/business/notifications'
            : role === 'TANKER_PROVIDER'
              ? '/tanker/notifications'
              : '/field-worker/dashboard';

  return (
    <div className="min-h-screen bg-background">
      <div className="flex min-h-screen">
        {open ? <button className="fixed inset-0 z-30 bg-navy/40 md:hidden" aria-label="Close menu overlay" onClick={() => setOpen(false)} /> : null}
        <aside
          className={cn(
            'fixed inset-y-0 left-0 z-40 flex flex-col border-r border-white/10 bg-navy-deep p-4 text-white transition-all duration-300 md:sticky md:top-0 md:h-screen',
            collapsed ? 'md:w-20' : 'md:w-72',
            'w-72',
            open ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
          )}
        >
          <div className="mb-8 flex items-center justify-between gap-2">
            {collapsed ? <span className="hidden text-sm font-semibold md:inline">WW</span> : <Logo href="/" />}
            <button className="md:hidden" onClick={() => setOpen(false)} aria-label="Close menu">
              <X className="h-5 w-5" />
            </button>
          </div>
          <nav className="flex-1 space-y-1 overflow-y-auto">
            {items.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={cn(
                    'flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm transition',
                    active ? 'bg-white text-navy shadow-sm' : 'text-slate-200 hover:bg-white/10'
                  )}
                  title={item.label}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className={collapsed ? 'md:hidden' : ''}>{item.label}</span>
                </Link>
              );
            })}
          </nav>
          <button
            type="button"
            className="mt-4 hidden items-center gap-2 rounded-xl px-3 py-2 text-sm text-slate-200 hover:bg-white/10 md:flex"
            onClick={() => setCollapsed((value) => !value)}
          >
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            {collapsed ? null : 'Collapse'}
          </button>
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 flex items-center justify-between border-b border-border bg-white/90 px-4 py-3 backdrop-blur">
            <button className="md:hidden" onClick={() => setOpen(true)} aria-label="Open menu">
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <p className="text-xs text-muted">
                <Link href="/" className="hover:text-navy">Home</Link>
                {' / '}
                {pathname.split('/').filter(Boolean).join(' / ') || 'dashboard'}
              </p>
              <p className="text-sm font-semibold text-navy">{user?.name}</p>
            </div>
            <div className="flex items-center gap-2">
              <Button asChild variant="outline" size="sm">
                <Link href="/">Back to landing page</Link>
              </Button>
              <Link href={notificationsHref} className="relative rounded-full border border-border p-2" aria-label="Notifications">
                <Bell className="h-4 w-4 text-navy" />
                {unread ? <span className="absolute -right-1 -top-1 rounded-full bg-red-600 px-1.5 text-[10px] text-white">{unread}</span> : null}
              </Link>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  logout();
                  router.push('/login');
                }}
              >
                <LogOut className="h-4 w-4" />
                Logout
              </Button>
            </div>
          </header>
          <main className="flex-1 p-4 md:p-6">{children}</main>
        </div>
      </div>
    </div>
  );
}
