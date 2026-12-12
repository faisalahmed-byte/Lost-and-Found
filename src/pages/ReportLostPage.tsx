import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, FilePlus2, Sparkles } from 'lucide-react';
import { ItemForm } from '@/components/items/ItemForm';
import { AppLayout } from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import type { ItemReport } from '@/types';

export function ReportLostPage() {
  const [submitted, setSubmitted] = useState<{ item: ItemReport; matchesCount: number } | null>(
    null
  );

  return (
    <AppLayout>
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
            <FilePlus2 className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
              Report a Lost Item
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Provide accurate details and a private distinguishing clue. Our AI engine immediately
              scans active found reports for potential matches.
            </p>
          </div>
        </div>

        {submitted ? (
          <Card className="border-emerald-200 bg-emerald-50/40">
            <CardContent className="pt-8 pb-8 text-center space-y-4">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h2 className="text-xl font-bold text-slate-900">
                Lost Report Published: {submitted.item.title}
              </h2>
              <p className="mx-auto max-w-md text-sm text-slate-600">
                {submitted.matchesCount > 0
                  ? `Great news! Our AI matching engine detected ${submitted.matchesCount} potential found-item match(es) above 60% confidence and notified both parties.`
                  : 'Your report is active. Whenever someone reports a matching found item, you will receive an instant notification.'}
              </p>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                {submitted.matchesCount > 0 && (
                  <Button asChild>
                    <Link to="/matches">
                      <Sparkles className="h-4 w-4" />
                      View AI Matches ({submitted.matchesCount})
                    </Link>
                  </Button>
                )}
                <Button asChild variant="secondary">
                  <Link to="/my-reports">
                    Manage My Reports
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button variant="outline" onClick={() => setSubmitted(null)}>
                  Submit Another Report
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <ItemForm itemType="lost" onSuccess={setSubmitted} />
        )}
      </div>
    </AppLayout>
  );
}
