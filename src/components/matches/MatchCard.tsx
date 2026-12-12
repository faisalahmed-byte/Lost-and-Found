import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  MapPin,
  MessageSquare,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { getMatchConfidenceLabel } from '@/lib/matching';
import { redactSensitiveDetails } from '@/lib/privacy';
import { cn, formatDate } from '@/lib/utils';
import type { MatchRecord } from '@/types';

interface MatchCardProps {
  match: MatchRecord;
  onDismiss?: (matchId: string) => void;
}

export function MatchCard({ match, onDismiss }: MatchCardProps) {
  const lost = match.lost_item;
  const found = match.found_item;
  if (!lost || !found) return null;

  const { label, tone } = getMatchConfidenceLabel(match.match_score);
  const scoreRounded = Math.round(match.match_score);
  const reasons = match.matching_reasons?.reasons ?? [];
  const locSim = Math.round(match.matching_reasons?.locationScore ?? 0);
  const dateSim = Math.round(match.matching_reasons?.dateScore ?? 0);

  const badgeVariant =
    tone === 'excellent'
      ? 'success'
      : tone === 'strong'
      ? 'default'
      : tone === 'possible'
      ? 'warning'
      : 'secondary';

  const barColor =
    tone === 'excellent'
      ? 'bg-emerald-600'
      : tone === 'strong'
      ? 'bg-indigo-600'
      : tone === 'possible'
      ? 'bg-amber-500'
      : 'bg-slate-400';

  return (
    <Card className="overflow-hidden transition-all duration-200 hover:shadow-soft">
      {/* Top Match Confidence Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base font-extrabold text-slate-900">
                {scoreRounded}% Match
              </span>
              <Badge variant={badgeVariant}>{label}</Badge>
            </div>
            <p className="text-[11px] text-slate-500">
              AI similarity assessment — ownership must be verified
            </p>
          </div>
        </div>

        <Badge
          variant={
            match.status === 'verified' || match.status === 'recovered'
              ? 'success'
              : match.status === 'dismissed'
              ? 'secondary'
              : 'default'
          }
          className="capitalize"
        >
          {match.status === 'verified' && <CheckCircle2 className="h-3 w-3" />}
          {match.status}
        </Badge>
      </div>

      <CardContent className="pt-5 space-y-5">
        {/* Progress bar */}
        <Progress value={scoreRounded} barClassName={barColor} className="h-2.5" />

        {/* Side-by-Side Lost & Found Previews */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Lost Item */}
          <div className="flex gap-3.5 rounded-xl border border-rose-100 bg-rose-50/30 p-3.5">
            <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-rose-100 bg-white">
              {lost.image_url ? (
                <img src={lost.image_url} alt={lost.title} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-xs text-rose-400">
                  No Photo
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <Badge variant="lost" className="text-[10px]">
                Lost Report
              </Badge>
              <h4 className="truncate text-sm font-bold text-slate-900">{lost.title}</h4>
              <p className="line-clamp-2 text-xs text-slate-600">
                {redactSensitiveDetails(lost.description)}
              </p>
              <div className="flex flex-wrap gap-x-3 gap-y-1 pt-1 text-[11px] text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3 w-3 text-rose-500" />
                  {lost.location}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  {formatDate(lost.item_date)}
                </span>
              </div>
            </div>
          </div>

          {/* Found Item */}
          <div className="flex gap-3.5 rounded-xl border border-sky-100 bg-sky-50/30 p-3.5">
            <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-sky-100 bg-white">
              {found.image_url ? (
                <img src={found.image_url} alt={found.title} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-xs text-sky-400">
                  No Photo
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <Badge variant="found" className="text-[10px]">
                Found Report
              </Badge>
              <h4 className="truncate text-sm font-bold text-slate-900">{found.title}</h4>
              <p className="line-clamp-2 text-xs text-slate-600">
                {redactSensitiveDetails(found.description)}
              </p>
              <div className="flex flex-wrap gap-x-3 gap-y-1 pt-1 text-[11px] text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3 w-3 text-sky-600" />
                  {found.location}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  {formatDate(found.item_date)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Sub-scores & Matching Reasons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3.5 border border-slate-100">
          <div className="space-y-1">
            <div className="flex justify-between text-xs font-medium text-slate-600">
              <span>Location Similarity</span>
              <span className="font-bold text-slate-900">{locSim}%</span>
            </div>
            <Progress value={locSim} barClassName="bg-sky-500" className="h-1.5" />
          </div>
          <div className="space-y-1">
            <div className="flex justify-between text-xs font-medium text-slate-600">
              <span>Date Proximity</span>
              <span className="font-bold text-slate-900">{dateSim}%</span>
            </div>
            <Progress value={dateSim} barClassName="bg-violet-500" className="h-1.5" />
          </div>
        </div>

        {reasons.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {reasons.map((reason) => (
              <span
                key={reason}
                className="inline-flex items-center rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700 border border-indigo-100"
              >
                {reason}
              </span>
            ))}
          </div>
        )}

        {/* CTAs */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild size="sm">
              <Link to={`/matches/${match.id}`}>
                View Match
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
            <Button asChild variant="secondary" size="sm">
              <Link to={`/matches/${match.id}#verify`}>
                <MessageSquare className="h-3.5 w-3.5" />
                Contact User
              </Link>
            </Button>
          </div>

          {onDismiss && match.status === 'pending' && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onDismiss(match.id)}
              className={cn('text-slate-500 hover:text-rose-600 hover:bg-rose-50')}
            >
              <XCircle className="h-3.5 w-3.5" />
              Not a Match
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
