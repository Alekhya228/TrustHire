'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  SearchCheck,
  PlusCircle,
  Flag,
  Building2,
  Bell,
  UserCheck,
  Briefcase,
  ShieldCheck,
  User,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const { user, unreadNotifications } = useAuth();
  const pathname = usePathname();

  const links = [
    { href: '/dashboard', label: 'Overview', icon: LayoutDashboard },
    { href: '/opportunities', label: 'Verify Opportunities', icon: SearchCheck },
    { href: '/opportunities/submit', label: 'Submit Opportunity', icon: PlusCircle },
    { href: '/reports', label: 'My Fraud Reports', icon: Flag },
    { href: '/reports/new', label: 'Report a Scam', icon: UserCheck },
    { href: '/companies', label: 'Company Directory', icon: Building2 },
    {
      href: '/notifications',
      label: `Notifications${unreadNotifications > 0 ? ` (${unreadNotifications})` : ''}`,
      icon: Bell,
    },
    { href: '/profile', label: 'Profile & Settings', icon: User },
  ];

  if (user?.role === 'RECRUITER') {
    links.splice(1, 0, {
      href: '/recruiter',
      label: 'Recruiter Verification',
      icon: Briefcase,
    });
  }

  if (user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN') {
    links.splice(1, 0, {
      href: '/admin',
      label: 'Admin Moderation',
      icon: ShieldCheck,
    });
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-6 lg:flex-row">
        <aside className="lg:w-64 lg:shrink-0">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-3 shadow-soft">
            <p className="px-3 pb-2 pt-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Workspace Navigation
            </p>
            <nav className="flex gap-1.5 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
              {links.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      'flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors',
                      active
                        ? 'bg-royal text-white shadow-sm'
                        : 'text-slate-600 hover:bg-lavender/70 hover:text-navy'
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="whitespace-nowrap">{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        </aside>
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}
