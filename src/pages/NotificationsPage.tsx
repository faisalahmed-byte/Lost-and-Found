import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bell, CheckCheck, CheckCircle2, Sparkles } from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { useApp } from '@/context/AppContext';
import { cn, formatRelativeTime } from '@/lib/utils';

export function NotificationsPage() {
  const { notifications, unreadCount, markNotificationRead, markAllNotificationsRead } = useApp();
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const visible = useMemo(
    () => (filter === 'unread' ? notifications.filter((n) => !n.is_read) : notifications),
    [notifications, filter]
  );

  return (
    <AppLayout>
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
              Notifications
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Real-time AI match alerts, ownership verification updates, and item recoveries.
            </p>
          </div>

          {unreadCount > 0 && (
            <Button variant="outline" size="sm" onClick={markAllNotificationsRead}>
              <CheckCheck className="h-4 w-4" />
              Mark All as Read ({unreadCount})
            </Button>
          )}
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={cn(
              'rounded-xl px-4 py-2 text-xs font-semibold transition-colors',
              filter === 'all'
                ? 'bg-indigo-600 text-white'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            )}
          >
            All ({notifications.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('unread')}
            className={cn(
              'rounded-xl px-4 py-2 text-xs font-semibold transition-colors',
              filter === 'unread'
                ? 'bg-indigo-600 text-white'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            )}
          >
            Unread ({unreadCount})
          </button>
        </div>

        {visible.length > 0 ? (
          <div className="space-y-3">
            {visible.map((n) => (
              <Card
                key={n.id}
                className={cn(
                  'p-4 transition-colors',
                  !n.is_read && 'border-indigo-200 bg-indigo-50/40'
                )}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div
                      className={cn(
                        'mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
                        !n.is_read
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 text-slate-500'
                      )}
                    >
                      <Sparkles className="h-4 w-4" />
                    </div>
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold text-slate-900">{n.title}</h3>
                        {!n.is_read && <Badge>New</Badge>}
                      </div>
                      <p className="text-sm text-slate-600">{n.message}</p>
                      <p className="text-xs text-slate-400">{formatRelativeTime(n.created_at)}</p>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-2 shrink-0">
                    {!n.is_read && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => markNotificationRead(n.id)}
                        className="h-7 text-xs text-indigo-600"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Mark read
                      </Button>
                    )}
                    {n.match_id && (
                      <Button asChild size="sm" variant="secondary">
                        <Link
                          to={`/matches/${n.match_id}`}
                          onClick={() => {
                            if (!n.is_read) markNotificationRead(n.id);
                          }}
                        >
                          Open Match
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Bell}
            title={filter === 'unread' ? 'All caught up!' : 'No notifications yet'}
            description="When our AI matching engine detects potential matches or someone sends a verification request, it will appear here."
          />
        )}
      </div>
    </AppLayout>
  );
}
