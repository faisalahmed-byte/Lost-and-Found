import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, CheckCircle, FilePlus, GitMerge } from '@phosphor-icons/react';
import { ItemForm } from '@/components/items/ItemForm';
import { AppLayout } from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useApp } from '@/context/AppContext';
import type { ItemReport } from '@/types';

export function ReportLostPage() {
  const { items } = useApp();
  const [searchParams] = useSearchParams();
  const claimForId = searchParams.get('claimFor') ?? undefined;
  const targetFoundItem = claimForId ? items.find((i) => i.id === claimForId) : undefined;

  const [submitted, setSubmitted] = useState<{
    item: ItemReport;
    matchesCount: number;
    matchId?: string;
  } | null>(null);

  return (
    <AppLayout>
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FEF1EC] border border-[#F8CFC0] text-[#B93815]">
            <FilePlus className="h-6 w-6" weight="duotone" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#181816]">
              Report a Lost Item
            </h1>
            <p className="mt-1 text-sm text-[#57534E]">
              Attach a photo or share whatever details you remember. Lost &amp; Found immediately scans
              active found reports using AI + deterministic fallback matching.
            </p>
          </div>
        </div>

        {targetFoundItem && !submitted && (
          <div className="rounded-xl border border-[#B8DDD9] bg-[#E7F3F2]/60 p-4 text-xs text-[#0D5C57]">
            <p className="font-bold">Claiming Found Report: {targetFoundItem.title}</p>
            <p className="mt-0.5 text-[#2E4F4C]">
              Submit your matching lost report below (including your private distinguishing clues) to
              link directly with this found item for verification.
            </p>
          </div>
        )}

        {submitted ? (
          <Card className="border-[#BBE7CA] bg-[#ECFDF3]/60">
            <CardContent className="pt-8 pb-8 text-center space-y-4">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-[#D1FAE5] text-[#15803D]">
                <CheckCircle className="h-8 w-8" weight="fill" />
              </div>
              <h2 className="font-display text-xl font-bold text-[#181816]">
                Lost Report Published: {submitted.item.title}
              </h2>
              <p className="mx-auto max-w-md text-sm text-[#52504B]">
                {submitted.matchesCount > 0
                  ? `Matching engine detected ${submitted.matchesCount} potential found-item match(es) and notified both parties.`
                  : 'Your report is active. Whenever someone reports a matching found item, you will receive an instant notification.'}
              </p>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                {submitted.matchesCount > 0 && (
                  <Button asChild>
                    <Link to={submitted.matchId ? `/matches/${submitted.matchId}` : '/matches'}>
                      <GitMerge className="h-4 w-4" weight="bold" />
                      {submitted.matchId
                        ? `Verify Match Now`
                        : `View AI Matches (${submitted.matchesCount})`}
                    </Link>
                  </Button>
                )}
                {submitted.matchesCount > 0 && (
                  <Button asChild variant="secondary">
                    <Link to="/matches">View AI Matches ({submitted.matchesCount})</Link>
                  </Button>
                )}
                <Button asChild variant="outline">
                  <Link to="/my-reports">
                    Manage My Reports
                    <ArrowRight className="h-4 w-4" weight="bold" />
                  </Link>
                </Button>
                <Button variant="ghost" onClick={() => setSubmitted(null)}>
                  Submit Another Report
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <ItemForm
            itemType="lost"
            prefillCategory={targetFoundItem?.category}
            prefillLocation={targetFoundItem?.location}
            targetMatchItemId={claimForId}
            onSuccess={setSubmitted}
          />
        )}
      </div>
    </AppLayout>
  );
}
