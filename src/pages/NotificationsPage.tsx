import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bell, CheckCircle, Checks, GitMerge } from '@phosphor-icons/react';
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
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#181816]">
              Notifications
            </h1>
            <p className="mt-1 text-sm text-[#57534E]">
              Match alerts, ownership verification updates, and item recoveries.
            </p>
          </div>

          {unreadCount > 0 && (
            <Button variant="outline" size="sm" onClick={markAllNotificationsRead}>
              <Checks className="h-4 w-4" weight="bold" />
              Mark All as Read ({unreadCount})
            </Button>
          )}
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={cn(
              'rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer tabular-nums',
              filter === 'all'
                ? 'bg-[#0D5C57] text-white'
                : 'bg-white text-[#52504B] border border-[#DFDBD2] hover:bg-[#FAF9F6]'
            )}
          >
            All ({notifications.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('unread')}
            className={cn(
              'rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer tabular-nums',
              filter === 'unread'
                ? 'bg-[#0D5C57] text-white'
                : 'bg-white text-[#52504B] border border-[#DFDBD2] hover:bg-[#FAF9F6]'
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
                  !n.is_read && 'border-[#B8DDD9] bg-[#E7F3F2]/40'
                )}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div
                      className={cn(
                        'mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg',
                        !n.is_read
                          ? 'bg-[#0D5C57] text-white'
                          : 'bg-[#EFECE4] text-[#57534E]'
                      )}
                    >
                      <GitMerge className="h-4 w-4" weight="bold" />
                    </div>
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold text-[#181816]">{n.title}</h3>
                        {!n.is_read && <Badge>New</Badge>}
                      </div>
                      <p className="text-sm text-[#52504B]">{n.message}</p>
                      <p className="font-mono text-xs text-[#78756E]">
                        {formatRelativeTime(n.created_at)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-2 shrink-0">
                    {!n.is_read && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => markNotificationRead(n.id)}
                        className="h-7 text-xs text-[#0D5C57]"
                      >
                        <CheckCircle className="h-3.5 w-3.5" weight="bold" />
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
                          <ArrowRight className="h-3.5 w-3.5" weight="bold" />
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
            description="When our matching engine detects potential matches or someone sends a verification request, it will appear here."
          />
        )}
      </div>
    </AppLayout>
  );
}
