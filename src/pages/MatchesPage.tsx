import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Info, Sparkles } from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { MatchCard } from '@/components/matches/MatchCard';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { useApp } from '@/context/AppContext';
import { useToast } from '@/context/ToastContext';
import { cn } from '@/lib/utils';

type MatchFilter = 'all' | 'pending' | 'verified' | 'recovered' | 'dismissed';

export function MatchesPage() {
  const { matches, dismissMatch } = useApp();
  const { toast } = useToast();
  const [filter, setFilter] = useState<MatchFilter>('all');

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
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-600">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Automatic Similarity Engine</span>
            </div>
            <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-slate-900">
              AI Potential Matches
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Matches scored above 60% using weighted category, semantic description, name,
              location, date, and color/brand signals.
            </p>
          </div>
          <Button asChild>
            <Link to="/report-lost">Report New Item</Link>
          </Button>
        </div>

        {/* Disclaimer */}
        <div className="flex items-start gap-3 rounded-xl border border-indigo-100 bg-indigo-50/70 p-4 text-xs text-indigo-900">
          <Info className="h-4 w-4 shrink-0 text-indigo-600 mt-0.5" />
          <p className="leading-relaxed">
            <strong>Verification Reminder:</strong> An AI match score indicates attribute similarity
            and <strong>never proves ownership on its own</strong>. Always use the verification
            workflow to confirm hidden distinguishing features before handing over any item.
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
                'rounded-xl px-4 py-2 text-xs font-semibold transition-colors',
                filter === tab.key
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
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
              <MatchCard key={match.id} match={match} onDismiss={handleDismiss} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Sparkles}
            title="No matches in this view"
            description="When lost and found reports reach at least 60% similarity, they appear here automatically."
            action={
              <Button asChild variant="outline">
                <Link to="/browse">Browse All Reports</Link>
              </Button>
            }
          />
        )}
      </div>
    </AppLayout>
  );
}
