import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Lock,
  MapPin,
  Send,
  ShieldCheck,
  Sparkles,
  User,
  XCircle,
} from 'lucide-react';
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
import { formatDate } from '@/lib/utils';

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
          icon={Sparkles}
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

  const isLostOwner = currentUser?.id === lost.user_id;
  const isFoundOwner = currentUser?.id === found.user_id;
  const isParticipant = isLostOwner || isFoundOwner || currentUser?.role === 'admin';
  const isVerified = match.status === 'verified' || match.status === 'recovered';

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
    const { error } = await markItemRecovered(itemId);
    if (error) {
      toast({ title: 'Permission Error', description: error, variant: 'error' });
      return;
    }
    toast({
      title: 'Item Marked as Recovered!',
      description: 'Congratulations on reuniting this item with its owner.',
      variant: 'success',
    });
  };

  const scoreFactors = [
    { label: 'Category Similarity (25%)', value: breakdown?.categoryScore ?? 0 },
    { label: 'Semantic Description (30%)', value: breakdown?.descriptionScore ?? 0 },
    { label: 'Item Name Match (15%)', value: breakdown?.titleScore ?? 0 },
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
                <ArrowLeft className="h-4 w-4" />
                Back
              </Link>
            </Button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                  {Math.round(match.match_score)}% Match Details
                </h1>
                <Badge
                  variant={
                    tone === 'excellent' ? 'success' : tone === 'strong' ? 'default' : 'warning'
                  }
                >
                  {label}
                </Badge>
              </div>
              <p className="text-xs text-slate-500">
                AI similarity score highlights potential matches and never proves ownership alone.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isLostOwner && lost.status !== 'recovered' && (
              <Button
                variant="success"
                size="sm"
                onClick={() => handleMarkRecovered(lost.id)}
              >
                <CheckCircle2 className="h-4 w-4" />
                Mark My Lost Item Recovered
              </Button>
            )}
            {isFoundOwner && found.status !== 'recovered' && (
              <Button
                variant="success"
                size="sm"
                onClick={() => handleMarkRecovered(found.id)}
              >
                <CheckCircle2 className="h-4 w-4" />
                Mark Found Item Returned
              </Button>
            )}
            {match.status === 'pending' && (
              <Button
                variant="outline"
                size="sm"
                onClick={async () => {
                  await dismissMatch(match.id);
                  toast({ title: 'Match Dismissed', variant: 'info' });
                }}
              >
                <XCircle className="h-4 w-4" />
                Not a Match
              </Button>
            )}
          </div>
        </div>

        {/* Side-by-side Comparison Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {[
            { item: lost, roleLabel: 'Lost Report', isOwner: isLostOwner, badge: 'lost' as const },
            { item: found, roleLabel: 'Found Report', isOwner: isFoundOwner, badge: 'found' as const },
          ].map(({ item, roleLabel, isOwner, badge }) => (
            <Card key={item.id} className="overflow-hidden">
              <div className="h-56 bg-slate-100 border-b border-slate-100">
                {item.image_url ? (
                  <img
                    src={item.image_url}
                    alt={item.title}
                    className="h-full w-full object-contain bg-slate-50"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-sm text-slate-400">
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
                  <h2 className="text-lg font-bold text-slate-900">{item.title}</h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    {redactSensitiveDetails(item.description)}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3.5 text-xs">
                  <div className="flex items-center gap-1.5 text-slate-700">
                    <MapPin className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                    <span className="font-medium">{item.location}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-700">
                    <Calendar className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                    <span className="font-medium">{formatDate(item.item_date)}</span>
                  </div>
                  <div>
                    <span className="text-slate-400">Color:</span>{' '}
                    <strong className="text-slate-700">{item.color || 'Not specified'}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400">Brand:</span>{' '}
                    <strong className="text-slate-700">{item.brand || 'Not specified'}</strong>
                  </div>
                  <div className="col-span-2 flex items-center gap-1.5 text-slate-700 pt-1 border-t border-slate-200/70">
                    <User className="h-3.5 w-3.5 text-slate-400" />
                    <span>
                      Reported by:{' '}
                      <strong>
                        {isOwner || isVerified
                          ? item.owner_profile?.full_name || 'Verified User'
                          : maskDisplayName(item.owner_profile?.full_name)}
                      </strong>
                    </span>
                  </div>
                </div>

                {/* Sensitive Clues Protection */}
                <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-3.5 text-xs">
                  <div className="flex items-center gap-1.5 font-bold text-indigo-900">
                    {isOwner || isVerified ? (
                      <ShieldCheck className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <Lock className="h-4 w-4 text-indigo-600" />
                    )}
                    <span>Distinguishing Ownership Clues</span>
                  </div>
                  {isOwner || isVerified ? (
                    <p className="mt-1 text-slate-800">
                      {item.distinguishing_features || 'No private clues entered.'}
                    </p>
                  ) : (
                    <p className="mt-1 text-indigo-800/80">
                      Protected to prevent false claims. Revealed only to the item owner or after
                      ownership verification is approved.
                    </p>
                  )}
                </div>

                {/* Custody location for found item (unlocked once verified or owner) */}
                {item.item_type === 'found' && item.custody_location && (
                  <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-3.5 text-xs">
                    <p className="font-bold text-emerald-900">Custody / Handoff Location</p>
                    <p className="mt-1 text-emerald-800">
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
                <Sparkles className="h-4 w-4 text-indigo-600" />
                Weighted AI Score Breakdown
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {scoreFactors.map((factor) => (
                <div key={factor.label} className="space-y-1">
                  <div className="flex justify-between text-xs font-medium text-slate-600">
                    <span>{factor.label}</span>
                    <span className="font-bold text-slate-900">{Math.round(factor.value)}%</span>
                  </div>
                  <Progress value={factor.value} className="h-2" />
                </div>
              ))}

              {breakdown?.reasons?.length ? (
                <div className="pt-2 border-t border-slate-100">
                  <p className="text-xs font-semibold text-slate-500 mb-2">Matching Signals</p>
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
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                Secure Ownership Verification Workflow
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              {isVerified && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
                  <p className="font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    Ownership Verified!
                  </p>
                  <p className="mt-1 text-xs">
                    Custody location: <strong>{found.custody_location || 'Coordinate in-app'}</strong>.
                    Once the item is physically returned, the report owner can click &ldquo;Mark
                    Recovered&rdquo;.
                  </p>
                </div>
              )}

              {/* Submit Verification Form */}
              {isParticipant && !isVerified && (
                <form onSubmit={handleSubmitProof} className="space-y-3">
                  <Label htmlFor="proof-msg">
                    Send Ownership Proof / Verification Message
                  </Label>
                  <p className="text-xs text-slate-500">
                    Describe private distinguishing details (initials, lockscreen, contents,
                    scratches) so the other user can confirm ownership without exposing your phone
                    number publicly.
                  </p>
                  <Textarea
                    id="proof-msg"
                    value={proofMessage}
                    onChange={(e) => setProofMessage(e.target.value)}
                    placeholder="Example: Inside the charging lid are engraved initials E.V. and a tiny scratch on the lower corner..."
                    rows={3}
                  />
                  <Button type="submit" disabled={submitting}>
                    <Send className="h-4 w-4" />
                    {submitting ? 'Sending...' : 'Send Verification Request'}
                  </Button>
                </form>
              )}

              {/* Verification Requests Thread */}
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Verification Requests ({matchVerifications.length})
                </h3>

                {matchVerifications.length === 0 ? (
                  <p className="text-sm text-slate-500">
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
                          className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-slate-800">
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
                          <p className="text-sm text-slate-700 leading-relaxed">{req.message}</p>

                          {canRespond && (
                            <div className="flex flex-wrap gap-2 pt-1">
                              <Button
                                size="sm"
                                variant="success"
                                onClick={() => handleRespond(req.id, 'approved')}
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Approve Ownership
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleRespond(req.id, 'rejected')}
                              >
                                <XCircle className="h-3.5 w-3.5" />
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
