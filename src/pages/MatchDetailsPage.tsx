import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarBlank,
  CheckCircle,
  GitMerge,
  Lock,
  MapPin,
  PaperPlaneRight,
  ShieldCheck,
  User,
  XCircle,
} from '@phosphor-icons/react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Label, Textarea } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { useApp } from '@/context/AppContext';
import { useToast } from '@/context/ToastContext';
import { getMatchConfidenceLabel } from '@/lib/matching';
import { maskDisplayName, redactSensitiveDetails } from '@/lib/privacy';
import { cn, formatDate } from '@/lib/utils';

export function MatchDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const {
    currentUser,
    matches,
    verifications,
    submitVerificationRequest,
    respondToVerification,
    markItemRecovered,
    dismissMatch,
  } = useApp();
  const { toast } = useToast();

  const [proofMessage, setProofMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const match = matches.find((m) => m.id === id);

  const matchVerifications = useMemo(
    () => verifications.filter((v) => v.match_id === id),
    [verifications, id]
  );

  if (!match || !match.lost_item || !match.found_item) {
    return (
      <AppLayout>
        <EmptyState
          icon={GitMerge}
          title="Match not found"
          description="This match record may have been removed or is not accessible to your account."
          action={
            <Button asChild>
              <Link to="/matches">Back to AI Matches</Link>
            </Button>
          }
        />
      </AppLayout>
    );
  }

  const lost = match.lost_item;
  const found = match.found_item;
  const { label, tone } = getMatchConfidenceLabel(match.match_score);
  const breakdown = match.matching_reasons;
  const usingGemini = breakdown?.semanticProvider === 'gemini';

  const isLostOwner = currentUser?.id === lost.user_id;
  const isFoundOwner = currentUser?.id === found.user_id;
  const isVerified = match.status === 'verified' || match.status === 'recovered';
  const isRecovered =
    match.status === 'recovered' ||
    lost.status === 'recovered' ||
    found.status === 'recovered';
  const hasPendingRequest = matchVerifications.some((v) => v.status === 'pending');

  const handoffCode = `LF-${match.id.replace(/[^a-zA-Z0-9]/g, '').slice(-6).toUpperCase()}`;

  const currentStage = isRecovered
    ? 4
    : isVerified
    ? 3
    : matchVerifications.length > 0
    ? 2
    : 1;

  const handleSubmitProof = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const { error } = await submitVerificationRequest(match.id, proofMessage);
    setSubmitting(false);
    if (error) {
      toast({ title: 'Verification Failed', description: error, variant: 'error' });
      return;
    }
    setProofMessage('');
    toast({
      title: 'Verification Request Sent',
      description: 'The other user has been notified to review your ownership clues.',
      variant: 'success',
    });
  };

  const handleRespond = async (requestId: string, status: 'approved' | 'rejected') => {
    const { error } = await respondToVerification(requestId, status);
    if (error) {
      toast({ title: 'Action Failed', description: error, variant: 'error' });
      return;
    }
    toast({
      title: status === 'approved' ? 'Ownership Verified!' : 'Request Declined',
      description:
        status === 'approved'
          ? 'Custody and handoff details are now unlocked for both parties.'
          : 'The requester has been notified.',
      variant: status === 'approved' ? 'success' : 'info',
    });
  };

  const handleMarkRecovered = async (itemId: string) => {
    const { error } = await markItemRecovered(itemId, match.id);
    if (error) {
      toast({ title: 'Permission Error', description: error, variant: 'error' });
      return;
    }
    toast({
      title: 'Item Marked as Recovered!',
      description: 'Both paired reports and this match are now closed as recovered.',
      variant: 'success',
    });
  };

  const scoreFactors = [
    { label: 'Category Similarity (25%)', value: breakdown?.categoryScore ?? 0 },
    { label: 'Cosine Semantic Match (30%)', value: breakdown?.descriptionScore ?? 0 },
    { label: 'Jaccard Item Name (15%)', value: breakdown?.titleScore ?? 0 },
    { label: 'Location Proximity (15%)', value: breakdown?.locationScore ?? 0 },
    { label: 'Date Proximity (10%)', value: breakdown?.dateScore ?? 0 },
    { label: 'Color & Brand (5%)', value: breakdown?.colorBrandScore ?? 0 },
  ];

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Back & Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Button asChild variant="outline" size="sm">
              <Link to="/matches">
                <ArrowLeft className="h-4 w-4" weight="bold" />
                Back
              </Link>
            </Button>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#181816] tabular-nums">
                  {Math.round(match.match_score)}% Match Details
                </h1>
                <Badge
                  variant={
                    tone === 'excellent' ? 'success' : tone === 'strong' ? 'default' : 'warning'
                  }
                >
                  {label}
                </Badge>
                <Badge variant="secondary" className="font-mono text-[11px]">
                  {usingGemini ? 'Gemini AI + Weighted Engine' : 'Deterministic Fallback Engine'}
                </Badge>
              </div>
              <p className="text-xs text-[#57534E]">
                Similarity score highlights potential matches and never proves ownership alone.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isVerified && isLostOwner && lost.status !== 'recovered' && (
              <Button
                variant="success"
                size="sm"
                onClick={() => handleMarkRecovered(lost.id)}
              >
                <CheckCircle className="h-4 w-4" weight="fill" />
                Mark My Lost Item Recovered
              </Button>
            )}
            {isVerified && isFoundOwner && found.status !== 'recovered' && (
              <Button
                variant="success"
                size="sm"
                onClick={() => handleMarkRecovered(found.id)}
              >
                <CheckCircle className="h-4 w-4" weight="fill" />
                Mark Found Item Returned
              </Button>
            )}
            {currentUser?.role === 'admin' && match.status === 'pending' && (
              <Button
                variant="outline"
                size="sm"
                onClick={async () => {
                  const res = await dismissMatch(match.id);
                  if (res.error) {
                    toast({ title: 'Action Failed', description: res.error, variant: 'error' });
                    return;
                  }
                  toast({ title: 'Match Dismissed', variant: 'info' });
                }}
              >
                <XCircle className="h-4 w-4" weight="bold" />
                Not a Match
              </Button>
            )}
          </div>
        </div>

        {/* Closed-Loop Recovery Stepper */}
        <div className="rounded-xl border border-[#DFDBD2] bg-white p-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { step: 1, title: 'Candidate Matched', desc: 'Scored via AI + fallback' },
              { step: 2, title: 'Proof Submitted', desc: 'Private clues sent' },
              { step: 3, title: 'Ownership Verified', desc: 'Custody details unlocked' },
              { step: 4, title: 'Item Recovered', desc: 'Closed loop complete' },
            ].map((s) => {
              const active = currentStage >= s.step;
              return (
                <div
                  key={s.step}
                  className={cn(
                    'rounded-lg border px-3 py-2.5 transition-colors',
                    active
                      ? 'border-[#B8DDD9] bg-[#E7F3F2]/70 text-[#0D5C57]'
                      : 'border-[#EFECE4] bg-[#FAF9F6] text-[#78756E]'
                  )}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        'font-mono flex h-5 w-5 items-center justify-center rounded text-[11px] font-bold',
                        active ? 'bg-[#0D5C57] text-white' : 'bg-[#DFDBD2] text-[#52504B]'
                      )}
                    >
                      {s.step}
                    </span>
                    <span className="text-xs font-bold">{s.title}</span>
                  </div>
                  <p className="mt-1 text-[11px] opacity-85">{s.desc}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Side-by-side Comparison Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {[
            { item: lost, roleLabel: 'Lost Report', isOwner: isLostOwner, badge: 'lost' as const },
            { item: found, roleLabel: 'Found Report', isOwner: isFoundOwner, badge: 'found' as const },
          ].map(({ item, roleLabel, isOwner, badge }) => (
            <Card key={item.id} className="overflow-hidden">
              <div className="h-56 bg-[#F6F4EF] border-b border-[#EFECE4]">
                {item.image_url ? (
                  <img
                    src={item.image_url}
                    alt={item.title}
                    className="h-full w-full object-contain bg-[#FAF9F6]"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-sm text-[#8C887F]">
                    No photo provided
                  </div>
                )}
              </div>
              <CardContent className="pt-5 space-y-4">
                <div className="flex items-center justify-between">
                  <Badge variant={badge}>{roleLabel}</Badge>
                  <Badge variant="secondary">{item.category}</Badge>
                </div>

                <div>
                  <h2 className="font-display text-lg font-bold text-[#181816]">{item.title}</h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#52504B]">
                    {redactSensitiveDetails(item.description)}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 rounded-xl bg-[#F6F4EF] border border-[#E6E2D8] p-3.5 text-xs">
                  <div className="flex items-center gap-1.5 text-[#181816]">
                    <MapPin className="h-3.5 w-3.5 text-[#0D5C57] shrink-0" weight="bold" />
                    <span className="font-medium">{item.location}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[#181816] tabular-nums">
                    <CalendarBlank className="h-3.5 w-3.5 text-[#0D5C57] shrink-0" weight="bold" />
                    <span className="font-medium">{formatDate(item.item_date)}</span>
                  </div>
                  <div>
                    <span className="text-[#78756E]">Color:</span>{' '}
                    <strong className="text-[#181816]">{item.color || 'Not specified'}</strong>
                  </div>
                  <div>
                    <span className="text-[#78756E]">Brand:</span>{' '}
                    <strong className="text-[#181816]">{item.brand || 'Not specified'}</strong>
                  </div>
                  <div className="col-span-2 flex items-center gap-1.5 text-[#52504B] pt-2 border-t border-[#DFDBD2]">
                    <User className="h-3.5 w-3.5 text-[#78756E]" weight="bold" />
                    <span>
                      Reported by:{' '}
                      <strong className="text-[#181816]">
                        {isOwner || isVerified
                          ? item.owner_profile?.full_name || 'Verified User'
                          : maskDisplayName(item.owner_profile?.full_name)}
                      </strong>
                    </span>
                  </div>
                </div>

                {/* Sensitive Clues Protection */}
                <div className="rounded-xl border border-[#B8DDD9] bg-[#E7F3F2]/60 p-3.5 text-xs">
                  <div className="flex items-center gap-1.5 font-bold text-[#0D5C57]">
                    {isOwner || isVerified ? (
                      <ShieldCheck className="h-4 w-4 text-[#15803D]" weight="bold" />
                    ) : (
                      <Lock className="h-4 w-4 text-[#0D5C57]" weight="bold" />
                    )}
                    <span>Distinguishing Ownership Clues</span>
                  </div>
                  {isOwner || isVerified ? (
                    <p className="mt-1 text-[#181816]">
                      {item.distinguishing_features || 'No private clues entered.'}
                    </p>
                  ) : (
                    <p className="mt-1 text-[#2E4F4C]">
                      Protected to prevent false claims. Revealed only to the item owner or after
                      ownership verification is approved.
                    </p>
                  )}
                </div>

                {/* Custody location for found item (unlocked once verified or owner) */}
                {item.item_type === 'found' && item.custody_location && (
                  <div className="rounded-xl border border-[#BBE7CA] bg-[#ECFDF3]/70 p-3.5 text-xs">
                    <p className="font-bold text-[#15803D]">Custody / Handoff Location</p>
                    <p className="mt-1 text-[#14532D]">
                      {isOwner || isVerified
                        ? item.custody_location
                        : 'Unlocked after ownership verification is approved by the finder.'}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        {/* AI Breakdown + Ownership Verification */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* AI Breakdown */}
          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <GitMerge className="h-4 w-4 text-[#0D5C57]" weight="bold" />
                Weighted Similarity Breakdown
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {scoreFactors.map((factor) => (
                <div key={factor.label} className="space-y-1">
                  <div className="flex justify-between text-xs font-medium text-[#52504B]">
                    <span>{factor.label}</span>
                    <span className="font-mono font-bold text-[#181816] tabular-nums">
                      {Math.round(factor.value)}%
                    </span>
                  </div>
                  <Progress value={factor.value} className="h-2" />
                </div>
              ))}

              {breakdown?.reasons?.length ? (
                <div className="pt-3 border-t border-[#EFECE4]">
                  <p className="text-xs font-semibold text-[#57534E] mb-2">Matching Signals</p>
                  <div className="flex flex-wrap gap-1.5">
                    {breakdown.reasons.map((r) => (
                      <Badge key={r} variant="default">
                        {r}
                      </Badge>
                    ))}
                  </div>
                </div>
              ) : null}
            </CardContent>
          </Card>

          {/* Secure Ownership Verification Workflow */}
          <Card id="verify" className="lg:col-span-7">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <ShieldCheck className="h-4 w-4 text-[#15803D]" weight="bold" />
                Secure Ownership Verification Workflow
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              {isVerified && (
                <div className="rounded-xl border border-[#BBE7CA] bg-[#ECFDF3] p-4 text-sm text-[#14532D] space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-bold flex items-center gap-1.5">
                      <CheckCircle className="h-4 w-4 text-[#15803D]" weight="fill" />
                      {isRecovered ? 'Item Recovered & Closed!' : 'Ownership Verified!'}
                    </p>
                    <span className="font-mono rounded-md bg-white border border-[#BBE7CA] px-2.5 py-0.5 text-xs font-bold text-[#15803D]">
                      Handoff Code: {handoffCode}
                    </span>
                  </div>
                  <p className="text-xs">
                    Custody location:{' '}
                    <strong>{found.custody_location || 'Coordinate in-app'}</strong>.{' '}
                    {!isRecovered &&
                      'Once the item is physically returned, confirm handoff using the green recovery button above to close both reports.'}
                  </p>
                </div>
              )}

              {/* Finder reference reminder when reviewing claims */}
              {isFoundOwner && !isVerified && found.distinguishing_features && (
                <div className="rounded-xl border border-[#F6DBA2] bg-[#FEF7E6] p-3.5 text-xs text-[#92400E]">
                  <p className="font-bold">Your Private Found-Item Clues (Compare Against Claims)</p>
                  <p className="mt-1">{found.distinguishing_features}</p>
                </div>
              )}

              {/* Submit Verification Form (Lost-item claimant proves ownership) */}
              {isLostOwner && !isVerified && !hasPendingRequest && (
                <form onSubmit={handleSubmitProof} className="space-y-3">
                  <Label htmlFor="proof-msg">Prove You Own This Item</Label>
                  <p className="text-xs text-[#57534E]">
                    Send private distinguishing details (initials, scratches, contents, stickers) to
                    the finder. They will compare your answer against their hidden notes before
                    approving handoff.
                  </p>
                  <Textarea
                    id="proof-msg"
                    value={proofMessage}
                    onChange={(e) => setProofMessage(e.target.value)}
                    placeholder="Example: Inside the charging lid are engraved initials or a small scratch on the back..."
                    rows={3}
                  />
                  <Button type="submit" disabled={submitting}>
                    <PaperPlaneRight className="h-4 w-4" weight="bold" />
                    {submitting ? 'Sending...' : 'Send Verification Request'}
                  </Button>
                </form>
              )}

              {/* Finder guidance before claimant submits proof */}
              {isFoundOwner && !isLostOwner && !isVerified && matchVerifications.length === 0 && (
                <div className="rounded-xl border border-[#DFDBD2] bg-[#FAF9F6] p-3.5 text-xs text-[#52504B] space-y-1">
                  <p className="font-bold text-[#181816]">Waiting for Claimant Proof</p>
                  <p>
                    The lost-item owner will submit their distinguishing details here. Once received,
                    compare their message against your private clues above and click{' '}
                    <strong>Approve Ownership</strong> below to unlock the handoff desk location.
                  </p>
                </div>
              )}

              {/* Note when awaiting finder review */}
              {!isVerified && hasPendingRequest && isLostOwner && (
                <div className="rounded-xl border border-[#F6DBA2] bg-[#FEF7E6] p-3.5 text-xs text-[#92400E]">
                  <p className="font-bold">Proof Sent: Awaiting Finder Review</p>
                  <p className="mt-0.5">
                    The finder has been notified and will approve or decline your claim below.
                  </p>
                </div>
              )}

              {/* Verification Requests Thread */}
              <div className="space-y-3 pt-2 border-t border-[#EFECE4]">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#78756E]">
                  Verification Requests ({matchVerifications.length})
                </h3>

                {matchVerifications.length === 0 ? (
                  <p className="text-sm text-[#57534E]">
                    No verification requests submitted yet for this match.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {matchVerifications.map((req) => {
                      const canRespond =
                        req.status === 'pending' &&
                        (currentUser?.id === req.receiver_id || currentUser?.role === 'admin');
                      return (
                        <div
                          key={req.id}
                          className="rounded-xl border border-[#DFDBD2] bg-[#FAF9F6] p-4 space-y-2.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#181816]">
                              From:{' '}
                              {currentUser?.id === req.requester_id
                                ? 'You'
                                : maskDisplayName(req.requester_profile?.full_name)}
                            </span>
                            <Badge
                              variant={
                                req.status === 'approved'
                                  ? 'success'
                                  : req.status === 'rejected'
                                  ? 'destructive'
                                  : 'warning'
                              }
                              className="capitalize"
                            >
                              {req.status}
                            </Badge>
                          </div>
                          <p className="text-sm text-[#2E2C28] leading-relaxed">{req.message}</p>

                          {canRespond && (
                            <div className="flex flex-wrap gap-2 pt-1">
                              <Button
                                size="sm"
                                variant="success"
                                onClick={() => handleRespond(req.id, 'approved')}
                              >
                                <CheckCircle className="h-3.5 w-3.5" weight="fill" />
                                Approve Ownership
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleRespond(req.id, 'rejected')}
                              >
                                <XCircle className="h-3.5 w-3.5" weight="bold" />
                                Decline
                              </Button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}
