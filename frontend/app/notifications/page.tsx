'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Bell, CheckCheck } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { apiRequest } from '@/lib/api';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { Button, Card, Skeleton } from '@/components/ui/primitives';
import { formatDate, formatEnumLabel } from '@/lib/utils';

interface NotificationItem {
  id: string;
  type: string;
  title: string;
  message: string;
  linkUrl?: string | null;
  isRead: boolean;
  createdAt: string;
}

export default function NotificationsPage() {
  const { user, refreshNotifications } = useAuth();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    apiRequest<{ items: NotificationItem[] }>('/users/notifications')
      .then((res) => setItems(res.data.items))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (user) load();
    else setLoading(false);
  }, [user]);

  const markRead = async (id: string) => {
    await apiRequest(`/users/notifications/${id}/read`, { method: 'PATCH' });
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    await refreshNotifications();
  };

  const markAllRead = async () => {
    await apiRequest('/users/notifications/read-all', { method: 'PATCH' });
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    await refreshNotifications();
  };

  return (
    <DashboardShell>
      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <Bell className="h-5 w-5 text-royal" />
            <div>
              <h1 className="text-xl font-bold text-navy">Notifications</h1>
              <p className="text-xs text-slate-500">
                Verification updates, report status alerts, and security notices
              </p>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={markAllRead} disabled={items.length === 0}>
            <CheckCheck className="h-4 w-4" />
            Mark all read
          </Button>
        </div>

        <div className="mt-5 space-y-3">
          {loading ? (
            Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-20 w-full" />)
          ) : items.length === 0 ? (
            <p className="rounded-xl bg-surface p-6 text-center text-sm text-slate-500">
              You have no notifications yet.
            </p>
          ) : (
            items.map((n) => (
              <div
                key={n.id}
                className={`flex flex-col justify-between gap-3 rounded-xl border p-4 sm:flex-row sm:items-center ${
                  n.isRead ? 'border-slate-100 bg-white' : 'border-royal/30 bg-paleblue/40'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-royal">
                      {formatEnumLabel(n.type)}
                    </span>
                    <span className="text-[11px] text-slate-400">{formatDate(n.createdAt)}</span>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-navy">{n.title}</p>
                  <p className="mt-0.5 text-xs text-slate-600">{n.message}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {n.linkUrl ? (
                    <Link href={n.linkUrl}>
                      <Button variant="secondary" size="sm">
                        Open
                      </Button>
                    </Link>
                  ) : null}
                  {!n.isRead ? (
                    <Button variant="outline" size="sm" onClick={() => markRead(n.id)}>
                      Mark read
                    </Button>
                  ) : null}
                </div>
              </div>
            ))
          )}
        </div>
      </Card>
    </DashboardShell>
  );
}
