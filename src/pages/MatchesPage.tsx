import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowCounterClockwise, GitMerge, Info } from '@phosphor-icons/react';
import { AppLayout } from '@/components/layout/AppLayout';
import { MatchCard } from '@/components/matches/MatchCard';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { useApp } from '@/context/AppContext';
import { useToast } from '@/context/ToastContext';
import { cn } from '@/lib/utils';

type MatchFilter = 'all' | 'pending' | 'verified' | 'recovered' | 'dismissed';

export function MatchesPage() {
  const { currentUser, matches, dismissMatch, refreshData } = useApp();
  const { toast } = useToast();
  const [filter, setFilter] = useState<MatchFilter>('all');
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshData();
    setRefreshing(false);
    toast({ title: 'Matches refreshed', description: 'Synced latest pairs from the database.', variant: 'info' });
  };

  const filtered = useMemo(() => {
    if (filter === 'all') return matches.filter((m) => m.status !== 'dismissed');
    return matches.filter((m) => m.status === filter);
  }, [matches, filter]);

  const handleDismiss = async (matchId: string) => {
    const { error } = await dismissMatch(matchId);
    if (error) {
      toast({ title: 'Could not dismiss', description: error, variant: 'error' });
      return;
    }
    toast({
      title: 'Marked as Not a Match',
      description: 'Moved to the Dismissed tab.',
      variant: 'info',
    });
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#181816]">
              AI Potential Matches
            </h1>
            <p className="mt-1 text-sm text-[#57534E]">
              Candidates scored above 60% using weighted category, semantic cosine similarity,
              Jaccard name matching, location, date, and color/brand signals.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" onClick={handleRefresh} disabled={refreshing}>
              <ArrowCounterClockwise className={cn('h-4 w-4', refreshing && 'animate-spin')} weight="bold" />
              {refreshing ? 'Refreshing...' : 'Refresh Matches'}
            </Button>
            <Button asChild>
              <Link to="/report-lost">Report New Item</Link>
            </Button>
          </div>
        </div>

        {/* Disclaimer */}
        <div className="flex items-start gap-3 rounded-xl border border-[#B8DDD9] bg-[#E7F3F2]/60 p-4 text-xs text-[#0D5C57]">
          <Info className="h-4 w-4 shrink-0 text-[#0D5C57] mt-0.5" weight="bold" />
          <p className="leading-relaxed">
            <strong>Verification Reminder:</strong> A match score indicates attribute similarity and{' '}
            <strong>never proves ownership on its own</strong>. Always verify hidden distinguishing
            details in Match Details before releasing any item.
          </p>
        </div>

        {/* Filter Tabs */}
        <div className="flex flex-wrap gap-2">
          {(
            [
              { key: 'all', label: 'Active Matches' },
              { key: 'pending', label: 'Pending Review' },
              { key: 'verified', label: 'Verified' },
              { key: 'recovered', label: 'Recovered' },
              { key: 'dismissed', label: 'Dismissed' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={cn(
                'rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer',
                filter === tab.key
                  ? 'bg-[#0D5C57] text-white'
                  : 'bg-white text-[#52504B] border border-[#DFDBD2] hover:bg-[#FAF9F6]'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Match List */}
        {filtered.length > 0 ? (
          <div className="space-y-5">
            {filtered.map((match) => (
              <MatchCard
                key={match.id}
                match={match}
                onDismiss={currentUser?.role === 'admin' ? handleDismiss : undefined}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={GitMerge}
            title="No matches in this view"
            description="When lost and found reports reach at least 60% similarity, they appear here automatically."
            action={
              <Button asChild variant="outline">
                <Link to="/browse">Browse Property Registry</Link>
              </Button>
            }
          />
        )}
      </div>
    </AppLayout>
  );
}
