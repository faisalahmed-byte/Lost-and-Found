import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle,
  Compass,
  FilePlus,
  GitMerge,
  MagnifyingGlass,
  Package,
} from '@phosphor-icons/react';
import { ItemCard } from '@/components/items/ItemCard';
import { ItemDetailModal } from '@/components/items/ItemDetailModal';
import { AppLayout } from '@/components/layout/AppLayout';
import { MatchCard } from '@/components/matches/MatchCard';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { useApp } from '@/context/AppContext';
import { useToast } from '@/context/ToastContext';
import type { ItemReport } from '@/types';

export function DashboardPage() {
  const { currentUser, items, matches, dismissMatch } = useApp();
  const { toast } = useToast();
  const [selectedItem, setSelectedItem] = useState<ItemReport | null>(null);

  const visibleItems = items.filter((i) => i.status !== 'removed');
  const totalLost = visibleItems.filter((i) => i.item_type === 'lost').length;
  const totalFound = visibleItems.filter((i) => i.item_type === 'found').length;
  const potentialMatches = matches.filter((m) => m.status !== 'dismissed').length;
  const recoveredCount = visibleItems.filter((i) => i.status === 'recovered').length;

  const recentReports = visibleItems.slice(0, 3);
  const recentMatches = matches.filter((m) => m.status !== 'dismissed').slice(0, 2);

  const handleDismiss = async (matchId: string) => {
    const { error } = await dismissMatch(matchId);
    if (error) {
      toast({ title: 'Action failed', description: error, variant: 'error' });
      return;
    }
    toast({ title: 'Match Dismissed', description: 'Marked as not a match.', variant: 'info' });
  };

  return (
    <AppLayout>
      <div className="space-y-8">
        {/* Welcome Banner */}
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4 rounded-xl border border-[#DFDBD2] bg-white p-6">
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#181816]">
              Welcome back, {currentUser?.full_name.split(' ')[0] ?? 'Explorer'}
            </h1>
            <p className="mt-1 text-sm text-[#57534E]">
              Track active reports, review match scores, and verify item handoffs.
            </p>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 shrink-0">
            <Button asChild size="sm" className="whitespace-nowrap">
              <Link to="/report-lost">
                <FilePlus className="h-4 w-4" weight="bold" />
                Report Lost Item
              </Link>
            </Button>
            <Button asChild variant="secondary" size="sm" className="whitespace-nowrap">
              <Link to="/report-found">
                <Package className="h-4 w-4" weight="bold" />
                Report Found Item
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm" className="whitespace-nowrap">
              <Link to="/browse">
                <Compass className="h-4 w-4" weight="bold" />
                Property Registry
              </Link>
            </Button>
          </div>
        </div>

        {/* Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              label: 'Total Lost Items',
              value: totalLost,
              icon: MagnifyingGlass,
              bg: 'bg-[#FEF1EC]',
              color: 'text-[#B93815]',
            },
            {
              label: 'Total Found Items',
              value: totalFound,
              icon: Package,
              bg: 'bg-[#ECF6FD]',
              color: 'text-[#0369A1]',
            },
            {
              label: 'Potential Matches',
              value: potentialMatches,
              icon: GitMerge,
              bg: 'bg-[#E7F3F2]',
              color: 'text-[#0D5C57]',
            },
            {
              label: 'Recovered Items',
              value: recoveredCount,
              icon: CheckCircle,
              bg: 'bg-[#ECFDF3]',
              color: 'text-[#15803D]',
            },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <Card key={stat.label}>
                <CardContent className="pt-5 pb-5 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-[#57534E]">{stat.label}</p>
                    <p className="font-mono mt-1 text-3xl font-bold text-[#181816] tabular-nums">
                      {stat.value}
                    </p>
                  </div>
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-xl ${stat.bg} ${stat.color}`}
                  >
                    <Icon className="h-6 w-6" weight="duotone" />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Recent AI Matches */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-[#181816]">Recent AI Matches</h2>
              <p className="text-xs text-[#57534E]">
                Top candidate pairs ranked by our 6-factor similarity + fallback engine
              </p>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link to="/matches">
                View All Matches
                <ArrowRight className="h-4 w-4" weight="bold" />
              </Link>
            </Button>
          </div>

          {recentMatches.length > 0 ? (
            <div className="space-y-4">
              {recentMatches.map((m) => (
                <MatchCard
                  key={m.id}
                  match={m}
                  onDismiss={currentUser?.role === 'admin' ? handleDismiss : undefined}
                />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={GitMerge}
              title="No active matches yet"
              description="Once lost and found items share matching attributes above 60%, they appear here automatically."
              action={
                <Button asChild>
                  <Link to="/report-lost">Report an Item</Link>
                </Button>
              }
            />
          )}
        </section>

        {/* Recent Reports */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-[#181816]">
                Recent Community Reports
              </h2>
              <p className="text-xs text-[#57534E]">Latest lost and found submissions</p>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link to="/browse">
                Browse All
                <ArrowRight className="h-4 w-4" weight="bold" />
              </Link>
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {recentReports.map((item) => (
              <ItemCard key={item.id} item={item} onViewDetails={setSelectedItem} />
            ))}
          </div>
        </section>
      </div>

      <ItemDetailModal item={selectedItem} onClose={() => setSelectedItem(null)} />
    </AppLayout>
  );
}
