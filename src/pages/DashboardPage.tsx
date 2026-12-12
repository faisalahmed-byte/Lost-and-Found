import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  FilePlus2,
  PackageCheck,
  Search,
  Sparkles,
} from 'lucide-react';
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
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 rounded-2xl border border-indigo-100 bg-white p-6 shadow-card">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              AI Recovery Workspace
            </p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900">
              Welcome back, {currentUser?.full_name.split(' ')[0] ?? 'Explorer'}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Track active reports, review AI match confidence scores, and verify item handoffs.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Button asChild>
              <Link to="/report-lost">
                <FilePlus2 className="h-4 w-4" />
                Report Lost Item
              </Link>
            </Button>
            <Button asChild variant="secondary">
              <Link to="/report-found">
                <PackageCheck className="h-4 w-4" />
                Report Found Item
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/browse">
                <Compass className="h-4 w-4" />
                Browse Items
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
              icon: Search,
              bg: 'bg-rose-50',
              color: 'text-rose-600',
            },
            {
              label: 'Total Found Items',
              value: totalFound,
              icon: PackageCheck,
              bg: 'bg-sky-50',
              color: 'text-sky-600',
            },
            {
              label: 'Potential Matches',
              value: potentialMatches,
              icon: Sparkles,
              bg: 'bg-indigo-50',
              color: 'text-indigo-600',
            },
            {
              label: 'Recovered Items',
              value: recoveredCount,
              icon: CheckCircle2,
              bg: 'bg-emerald-50',
              color: 'text-emerald-600',
            },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <Card key={stat.label}>
                <CardContent className="pt-5 pb-5 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-slate-500">{stat.label}</p>
                    <p className="mt-1 text-3xl font-extrabold text-slate-900">{stat.value}</p>
                  </div>
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-2xl ${stat.bg} ${stat.color}`}
                  >
                    <Icon className="h-6 w-6" />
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
              <h2 className="text-lg font-bold text-slate-900">Recent AI Matches</h2>
              <p className="text-xs text-slate-500">
                Top candidate pairs ranked by our 6-factor similarity engine
              </p>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link to="/matches">
                View All Matches
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>

          {recentMatches.length > 0 ? (
            <div className="space-y-4">
              {recentMatches.map((m) => (
                <MatchCard key={m.id} match={m} onDismiss={handleDismiss} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={Sparkles}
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
              <h2 className="text-lg font-bold text-slate-900">Recent Community Reports</h2>
              <p className="text-xs text-slate-500">Latest lost and found submissions</p>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link to="/browse">
                Browse All
                <ArrowRight className="h-4 w-4" />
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
