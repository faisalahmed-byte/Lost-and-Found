import { useMemo, useState } from 'react';
import {
  ArrowCounterClockwise,
  CheckCircle,
  GitMerge,
  MagnifyingGlass,
  Prohibit,
  ShieldWarning,
  Trash,
  Users,
} from '@phosphor-icons/react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { useApp } from '@/context/AppContext';
import { useToast } from '@/context/ToastContext';
import { formatDate } from '@/lib/utils';

export function AdminPage() {
  const {
    items,
    profiles,
    matches,
    platformStats,
    adminSetItemStatus,
    adminDeleteItem,
  } = useApp();
  const { toast } = useToast();
  const [search, setSearch] = useState('');

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) =>
      q
        ? item.title.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          item.location.toLowerCase().includes(q)
        : true
    );
  }, [items, search]);

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of items.filter((i) => i.status !== 'removed')) {
      counts.set(item.category, (counts.get(item.category) ?? 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [items]);

  const recoveryRate =
    platformStats.itemsReported > 0
      ? Math.round((platformStats.itemsRecovered / platformStats.itemsReported) * 100)
      : 0;

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#181816] flex items-center gap-2">
              <ShieldWarning className="h-6 w-6 text-[#0D5C57]" weight="duotone" />
              Admin Console
            </h1>
            <p className="mt-1 text-sm text-[#57534E]">
              Moderate reports, manage platform users, and review recovery analytics.
            </p>
          </div>
        </div>

        {/* Recovery Statistics */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-5 pb-5">
              <p className="text-xs font-medium text-[#57534E]">Total Reports</p>
              <p className="font-mono mt-1 text-3xl font-bold text-[#181816] tabular-nums">
                {items.length}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5 pb-5">
              <p className="text-xs font-medium text-[#57534E]">Registered Users</p>
              <p className="font-mono mt-1 text-3xl font-bold text-[#0D5C57] tabular-nums">
                {profiles.length}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5 pb-5">
              <p className="text-xs font-medium text-[#57534E]">Active AI Matches</p>
              <p className="font-mono mt-1 text-3xl font-bold text-[#0369A1] tabular-nums">
                {matches.length}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5 pb-5">
              <p className="text-xs font-medium text-[#57534E]">Recovery Rate</p>
              <p className="font-mono mt-1 text-3xl font-bold text-[#15803D] tabular-nums">
                {recoveryRate}%
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Category Analytics */}
          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <GitMerge className="h-4 w-4 text-[#0D5C57]" weight="bold" />
                Reports by Category
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {categoryCounts.map(([cat, count]) => {
                const pct =
                  platformStats.itemsReported > 0
                    ? Math.round((count / platformStats.itemsReported) * 100)
                    : 0;
                return (
                  <div key={cat} className="space-y-1">
                    <div className="flex justify-between text-xs font-medium text-[#52504B]">
                      <span>{cat}</span>
                      <span className="font-mono tabular-nums">
                        {count} ({pct}%)
                      </span>
                    </div>
                    <Progress value={pct} className="h-2" />
                  </div>
                );
              })}
            </CardContent>
          </Card>

          {/* Users Table */}
          <Card className="lg:col-span-7">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Users className="h-4 w-4 text-[#0D5C57]" weight="bold" />
                Users Directory ({profiles.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {profiles.map((user) => {
                const reportCount = items.filter((i) => i.user_id === user.id).length;
                return (
                  <div
                    key={user.id}
                    className="flex items-center justify-between rounded-lg border border-[#EFECE4] bg-[#FAF9F6] px-4 py-3"
                  >
                    <div>
                      <p className="text-sm font-bold text-[#181816]">{user.full_name}</p>
                      <p className="text-xs text-[#57534E] tabular-nums">
                        Joined {formatDate(user.created_at)} • {reportCount} report(s)
                      </p>
                    </div>
                    <Badge variant={user.role === 'admin' ? 'default' : 'secondary'}>
                      {user.role}
                    </Badge>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>

        {/* Reports Moderation */}
        <Card>
          <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <CardTitle className="text-base">Manage Reported Content</CardTitle>
            <div className="relative w-full sm:w-72">
              <MagnifyingGlass className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#78756E]" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter reports..."
                className="pl-9 h-9"
              />
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {filteredItems.map((item) => (
              <div
                key={item.id}
                className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-xl border border-[#DFDBD2] p-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={item.item_type === 'lost' ? 'lost' : 'found'}>
                      {item.item_type}
                    </Badge>
                    <Badge variant="secondary">{item.category}</Badge>
                    <Badge
                      variant={
                        item.status === 'removed'
                          ? 'destructive'
                          : item.status === 'recovered'
                          ? 'success'
                          : item.status === 'matched'
                          ? 'warning'
                          : 'default'
                      }
                      className="capitalize"
                    >
                      {item.status}
                    </Badge>
                  </div>
                  <p className="font-bold text-[#181816] truncate">{item.title}</p>
                  <p className="text-xs text-[#57534E] tabular-nums">
                    {item.location} • {formatDate(item.item_date)} • By{' '}
                    {item.owner_profile?.full_name ?? 'User'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {item.status !== 'removed' ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={async () => {
                        await adminSetItemStatus(item.id, 'removed');
                        toast({
                          title: 'Report Hidden',
                          description: 'Marked as removed from public listings.',
                          variant: 'warning',
                        });
                      }}
                    >
                      <Prohibit className="h-3.5 w-3.5 text-[#B45309]" weight="bold" />
                      Remove from Feed
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={async () => {
                        await adminSetItemStatus(item.id, 'active');
                        toast({ title: 'Report Restored', variant: 'success' });
                      }}
                    >
                      <ArrowCounterClockwise className="h-3.5 w-3.5 text-[#15803D]" weight="bold" />
                      Restore
                    </Button>
                  )}

                  {item.status !== 'recovered' && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={async () => {
                        await adminSetItemStatus(item.id, 'recovered');
                        toast({ title: 'Marked Recovered', variant: 'success' });
                      }}
                    >
                      <CheckCircle className="h-3.5 w-3.5 text-[#15803D]" weight="fill" />
                      Resolve
                    </Button>
                  )}

                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={async () => {
                      await adminDeleteItem(item.id);
                      toast({ title: 'Report Permanently Deleted', variant: 'info' });
                    }}
                  >
                    <Trash className="h-3.5 w-3.5" weight="bold" />
                    Delete
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
