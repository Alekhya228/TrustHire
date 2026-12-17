'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ShieldCheck,
  Bell,
  Menu,
  X,
  Search,
  Building2,
  Flag,
  LayoutDashboard,
  ShieldAlert,
  LogOut,
  Briefcase,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/primitives';
import { cn, formatEnumLabel } from '@/lib/utils';

export function Navbar() {
  const { user, unreadNotifications, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { href: '/opportunities', label: 'Verify Opportunity', icon: Search },
    { href: '/companies', label: 'Verified Companies', icon: Building2 },
    { href: '/warnings', label: 'Community Warnings', icon: ShieldAlert },
    { href: '/reports/new', label: 'Report Fraud', icon: Flag },
  ];

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    router.push('/');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy text-white shadow-sm">
              <ShieldCheck className="h-5 w-5 text-paleblue" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight text-navy">TrustHire</span>
              <span className="hidden sm:block text-[10px] font-medium uppercase tracking-wider text-slate-500">
                Verify Before You Trust
              </span>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-1">
            {navLinks.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                    active
                      ? 'bg-lavender text-royal'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-navy'
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:flex items-center gap-3">
          {user ? (
            <>
              <Link
                href="/notifications"
                aria-label="Notifications"
                className="relative rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 hover:text-navy"
              >
                <Bell className="h-4 w-4" />
                {unreadNotifications > 0 ? (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-status-reported px-1 text-[10px] font-bold text-white">
                    {unreadNotifications}
                  </span>
                ) : null}
              </Link>

              {(user.role === 'ADMIN' || user.role === 'SUPER_ADMIN') && (
                <Link href="/admin">
                  <Button variant="secondary" size="sm">
                    <ShieldCheck className="h-4 w-4" />
                    Moderation Console
                  </Button>
                </Link>
              )}

              {user.role === 'RECRUITER' && (
                <Link href="/recruiter">
                  <Button variant="secondary" size="sm">
                    <Briefcase className="h-4 w-4" />
                    Recruiter Hub
                  </Button>
                </Link>
              )}

              <Link href="/dashboard">
                <Button variant="outline" size="sm">
                  <LayoutDashboard className="h-4 w-4" />
                  <span>{user.fullName.split(' ')[0]}</span>
                  <span className="rounded bg-lavender px-1.5 py-0.5 text-[10px] font-semibold text-royal">
                    {formatEnumLabel(user.role)}
                  </span>
                </Button>
              </Link>

              <Button variant="ghost" size="sm" onClick={handleLogout} title="Sign out">
                <LogOut className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <>
              <Link href="/login">
                <Button variant="ghost" size="sm">
                  Sign In
                </Button>
              </Link>
              <Link href="/signup">
                <Button variant="primary" size="sm">
                  Get Started
                </Button>
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="rounded-xl border border-slate-200 p-2 text-navy lg:hidden"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen ? (
        <div className="border-t border-slate-200 bg-white px-4 py-4 lg:hidden">
          <div className="space-y-1">
            {navLinks.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-navy hover:bg-lavender/70"
                >
                  <Icon className="h-4 w-4 text-royal" />
                  {item.label}
                </Link>
              );
            })}
          </div>
          <div className="mt-4 border-t border-slate-200 pt-4">
            {user ? (
              <div className="space-y-2">
                <Link
                  href="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-between rounded-xl bg-surface px-3 py-2.5 text-sm font-semibold text-navy"
                >
                  <span>Dashboard ({user.fullName})</span>
                  <span className="text-xs text-royal">{formatEnumLabel(user.role)}</span>
                </Link>
                {user.role === 'RECRUITER' && (
                  <Link
                    href="/recruiter"
                    onClick={() => setMobileOpen(false)}
                    className="block rounded-xl bg-lavender px-3 py-2.5 text-sm font-semibold text-royal"
                  >
                    Recruiter Hub
                  </Link>
                )}
                {(user.role === 'ADMIN' || user.role === 'SUPER_ADMIN') && (
                  <Link
                    href="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="block rounded-xl bg-lavender px-3 py-2.5 text-sm font-semibold text-royal"
                  >
                    Moderation Console
                  </Link>
                )}
                <Button variant="outline" className="w-full" onClick={handleLogout}>
                  Sign Out
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link href="/login" onClick={() => setMobileOpen(false)}>
                  <Button variant="outline" className="w-full">
                    Sign In
                  </Button>
                </Link>
                <Link href="/signup" onClick={() => setMobileOpen(false)}>
                  <Button variant="primary" className="w-full">
                    Sign Up
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}
