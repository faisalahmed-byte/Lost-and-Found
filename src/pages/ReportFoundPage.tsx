import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, CheckCircle, GitMerge, Package } from '@phosphor-icons/react';
import { ItemForm } from '@/components/items/ItemForm';
import { AppLayout } from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useApp } from '@/context/AppContext';
import type { ItemReport } from '@/types';

export function ReportFoundPage() {
  const { items } = useApp();
  const [searchParams] = useSearchParams();
  const forLostId = searchParams.get('forLostId') ?? undefined;
  const targetLostItem = forLostId ? items.find((i) => i.id === forLostId) : undefined;

  const [submitted, setSubmitted] = useState<{
    item: ItemReport;
    matchesCount: number;
    matchId?: string;
  } | null>(null);

  return (
    <AppLayout>
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#ECF6FD] border border-[#BAE0F8] text-[#0369A1]">
            <Package className="h-6 w-6" weight="duotone" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#181816]">
              Report a Found Item
            </h1>
            <p className="mt-1 text-sm text-[#57534E]">
              Help return someone&apos;s belongings safely. Keep secret identifying details private
              so true owners can verify themselves before pickup.
            </p>
          </div>
        </div>

        {targetLostItem && !submitted && (
          <div className="rounded-xl border border-[#B8DDD9] bg-[#E7F3F2]/60 p-4 text-xs text-[#0D5C57]">
            <p className="font-bold">Reporting Match for Lost Item: {targetLostItem.title}</p>
            <p className="mt-0.5 text-[#2E4F4C]">
              Add a photo or custody location below so the owner can submit verification proof and
              reclaim it safely.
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
                Found Report Published: {submitted.item.title}
              </h2>
              <p className="mx-auto max-w-md text-sm text-[#52504B]">
                {submitted.matchesCount > 0
                  ? `Matching engine found ${submitted.matchesCount} matching lost report(s) and automatically sent notifications!`
                  : 'Your found report is now active. Potential owners will be matched and notified automatically.'}
              </p>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                {submitted.matchesCount > 0 && (
                  <Button asChild>
                    <Link to="/matches">
                      <GitMerge className="h-4 w-4" weight="bold" />
                      Inspect AI Matches ({submitted.matchesCount})
                    </Link>
                  </Button>
                )}
                <Button asChild variant="secondary">
                  <Link to="/my-reports">
                    Go to My Reports
                    <ArrowRight className="h-4 w-4" weight="bold" />
                  </Link>
                </Button>
                <Button variant="outline" onClick={() => setSubmitted(null)}>
                  Report Another Found Item
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <ItemForm
            itemType="found"
            prefillCategory={targetLostItem?.category}
            prefillLocation={targetLostItem?.location}
            targetMatchItemId={forLostId}
            onSuccess={setSubmitted}
          />
        )}
      </div>
    </AppLayout>
  );
}
