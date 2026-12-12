import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarBlank,
  CheckCircle,
  GitMerge,
  MapPin,
  XCircle,
} from '@phosphor-icons/react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { getMatchConfidenceLabel } from '@/lib/matching';
import { redactSensitiveDetails } from '@/lib/privacy';
import { formatDate } from '@/lib/utils';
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
  const usingGemini = match.matching_reasons?.semanticProvider === 'gemini';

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
      ? 'bg-[#15803D]'
      : tone === 'strong'
      ? 'bg-[#0D5C57]'
      : tone === 'possible'
      ? 'bg-[#B45309]'
      : 'bg-[#78756E]';

  return (
    <Card className="overflow-hidden transition-colors duration-150 hover:border-[#BDB7AA]">
      {/* Top Match Confidence Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFECE4] bg-[#FAF9F6] px-5 py-3.5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0D5C57] text-white">
            <GitMerge className="h-4 w-4" weight="bold" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-base font-bold text-[#181816] tabular-nums">
                {scoreRounded}% Match
              </span>
              <Badge variant={badgeVariant}>{label}</Badge>
              <Badge variant="secondary" className="font-mono text-[10px]">
                {usingGemini ? 'Gemini AI + Weighted' : 'Local Fallback Engine'}
              </Badge>
            </div>
            <p className="text-[11px] text-[#57534E]">
              Similarity score suggests a candidate. Ownership verification is still required.
            </p>
          </div>
        </div>

        <Badge
          variant={
            match.status === 'verified' || match.status === 'recovered'
              ? 'success'
              : match.status === 'dismissed'
              ? 'secondary'
              : 'warning'
          }
          className="capitalize"
        >
          {(match.status === 'verified' || match.status === 'recovered') && (
            <CheckCircle className="h-3 w-3" weight="fill" />
          )}
          {match.status}
        </Badge>
      </div>

      <CardContent className="pt-5 space-y-5">
        <Progress value={scoreRounded} barClassName={barColor} className="h-2" />

        {/* Side-by-Side Lost & Found Previews */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Lost Item */}
          <div className="flex gap-3.5 rounded-xl border border-[#F8CFC0] bg-[#FEF1EC]/45 p-3.5">
            <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-[#F8CFC0] bg-white">
              {lost.image_url ? (
                <img src={lost.image_url} alt={lost.title} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-xs text-[#B93815]">
                  No Photo
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <Badge variant="lost" className="text-[10px]">
                Lost Report
              </Badge>
              <h4 className="truncate text-sm font-bold text-[#181816]">{lost.title}</h4>
              <p className="line-clamp-2 text-xs text-[#52504B]">
                {redactSensitiveDetails(lost.description)}
              </p>
              <div className="flex flex-wrap gap-x-3 gap-y-1 pt-1 text-[11px] text-[#57534E]">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3 w-3 text-[#B93815]" weight="bold" />
                  {lost.location}
                </span>
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <CalendarBlank className="h-3 w-3" weight="bold" />
                  {formatDate(lost.item_date)}
                </span>
              </div>
            </div>
          </div>

          {/* Found Item */}
          <div className="flex gap-3.5 rounded-xl border border-[#BAE0F8] bg-[#ECF6FD]/50 p-3.5">
            <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-[#BAE0F8] bg-white">
              {found.image_url ? (
                <img src={found.image_url} alt={found.title} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-xs text-[#0369A1]">
                  No Photo
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <Badge variant="found" className="text-[10px]">
                Found Report
              </Badge>
              <h4 className="truncate text-sm font-bold text-[#181816]">{found.title}</h4>
              <p className="line-clamp-2 text-xs text-[#52504B]">
                {redactSensitiveDetails(found.description)}
              </p>
              <div className="flex flex-wrap gap-x-3 gap-y-1 pt-1 text-[11px] text-[#57534E]">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3 w-3 text-[#0369A1]" weight="bold" />
                  {found.location}
                </span>
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <CalendarBlank className="h-3 w-3" weight="bold" />
                  {formatDate(found.item_date)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Reasons & Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#EFECE4]">
          <div className="flex flex-wrap items-center gap-1.5">
            {reasons.map((r) => (
              <span
                key={r}
                className="rounded-md bg-[#E7F3F2] border border-[#B8DDD9] px-2 py-0.5 text-[11px] font-medium text-[#0D5C57]"
              >
                {r}
              </span>
            ))}
            <span className="font-mono text-[11px] text-[#78756E] ml-1 tabular-nums">
              Loc {locSim}% • Date {dateSim}%
            </span>
          </div>

          <div className="flex items-center gap-2">
            {onDismiss && match.status === 'pending' && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onDismiss(match.id)}
              >
                <XCircle className="h-3.5 w-3.5" weight="bold" />
                Not a Match
              </Button>
            )}
            <Button asChild size="sm">
              <Link to={`/matches/${match.id}`}>
                View Match
                <ArrowRight className="h-3.5 w-3.5" weight="bold" />
              </Link>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
