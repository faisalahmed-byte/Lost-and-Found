import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle,
  Compass,
  FilePlus,
  GitMerge,
  Lock,
  MagnifyingGlass,
  Package,
  ShieldCheck,
} from '@phosphor-icons/react';
import { ItemCard } from '@/components/items/ItemCard';
import { ItemDetailModal } from '@/components/items/ItemDetailModal';
import { BrandLogo } from '@/components/layout/BrandLogo';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useApp } from '@/context/AppContext';
import type { ItemReport } from '@/types';

export function LandingPage() {
  const { items, platformStats, currentUser, aiAvailable } = useApp();
  const [selectedItem, setSelectedItem] = useState<ItemReport | null>(null);

  const recentItems = items.filter((i) => i.status !== 'removed').slice(0, 6);

  return (
    <div className="min-h-screen bg-[#F6F4EF] text-[#181816] flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-[#DFDBD2] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <BrandLogo to="/" />

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#52504B]">
            <Link to="/browse" className="hover:text-[#0D5C57] transition-colors">
              Property Registry
            </Link>
            <Link to="/report-lost" className="hover:text-[#0D5C57] transition-colors">
              Report Lost
            </Link>
            <Link to="/report-found" className="hover:text-[#0D5C57] transition-colors">
              Report Found
            </Link>
            <a href="#workflow" className="hover:text-[#0D5C57] transition-colors">
              How Verification Works
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            {currentUser ? (
              <Button asChild size="sm">
                <Link to="/dashboard">
                  Open Dashboard
                  <ArrowRight className="h-4 w-4" weight="bold" />
                </Link>
              </Button>
            ) : (
              <>
                <Button asChild variant="ghost" size="sm">
                  <Link to="/login">Login</Link>
                </Button>
                <Button asChild size="sm">
                  <Link to="/signup">Get Started</Link>
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section — Asymmetric Editorial Split */}
      <section className="border-b border-[#DFDBD2] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <h1 className="font-display text-4xl font-extrabold tracking-[-0.03em] text-[#181816] sm:text-5xl lg:text-[56px] lg:leading-[1.06]">
                Lost something?{' '}
                <span className="text-[#0D5C57]">Let&apos;s bring it back.</span>
              </h1>

              <p className="text-base sm:text-lg leading-relaxed text-[#52504B] max-w-[60ch]">
                Lost &amp; Found is a centralized property recovery registry. Report missing or found
                items with a photo or quick description, let AI and deterministic similarity matching
                pair candidates, and verify private clues before handoff.
              </p>

              {/* Direct Wayfinding Actions */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button asChild size="lg">
                  <Link to={currentUser ? '/report-lost' : '/signup'}>
                    <FilePlus className="h-4 w-4" weight="bold" />
                    Report Lost Item
                  </Link>
                </Button>
                <Button asChild variant="secondary" size="lg">
                  <Link to={currentUser ? '/report-found' : '/signup'}>
                    <Package className="h-4 w-4" weight="bold" />
                    Report Found Item
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg">
                  <Link to="/browse">
                    <Compass className="h-4 w-4" weight="bold" />
                    Browse Property Registry
                  </Link>
                </Button>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs font-medium text-[#57534E]">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-[#15803D]" weight="bold" />
                  Private clues locked until approved
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <GitMerge className="h-4 w-4 text-[#0D5C57]" weight="bold" />
                  {aiAvailable
                    ? 'Gemini AI + local fallback active'
                    : '6-factor Cosine & Jaccard fallback active'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="h-4 w-4 text-[#0369A1]" weight="bold" />
                  Closed-loop verified handoff
                </span>
              </div>
            </div>

            {/* Right: Live Dispatch Verification Ledger */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-[#DFDBD2] bg-[#FAF9F6] p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-[#E6E2D8] pb-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#52504B]">
                    Live Verification Ledger
                  </span>
                  <span className="font-mono rounded-md bg-[#ECFDF3] border border-[#BBE7CA] px-2.5 py-0.5 text-xs font-bold text-[#15803D] tabular-nums">
                    94% Match
                  </span>
                </div>

                <div className="space-y-3">
                  <div className="rounded-xl border border-[#F8CFC0] bg-white p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="lost">Lost Report</Badge>
                      <span className="font-mono text-[11px] text-[#78756E]">Electronics</span>
                    </div>
                    <p className="mt-1.5 text-sm font-bold text-[#181816]">
                      Apple AirPods Pro in Brown Leather Case
                    </p>
                    <p className="mt-0.5 text-xs text-[#57534E]">
                      Central Science Library, 2nd Floor
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#BAE0F8] bg-white p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="found">Found Report</Badge>
                      <span className="font-mono text-[11px] text-[#15803D] font-semibold">
                        Security Desk Custody
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm font-bold text-[#181816]">
                      AirPods Pro in Dark Brown Protective Case
                    </p>
                    <p className="mt-0.5 text-xs text-[#57534E]">
                      Central Science Library Study Hall
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-[#B8DDD9] bg-[#E7F3F2]/60 p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#0D5C57]">
                    <span className="inline-flex items-center gap-1.5">
                      <Lock className="h-3.5 w-3.5" weight="bold" />
                      Ownership Gate
                    </span>
                    <span className="font-mono text-[11px]">Handoff locked</span>
                  </div>
                  <p className="text-xs text-[#2E4F4C] leading-relaxed">
                    Claimant confirms hidden detail (e.g., engraved initials &ldquo;E.V.&rdquo;)
                    before pickup desk location is unlocked.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Closed-Loop Workflow + Live Stats */}
      <section id="workflow" className="mx-auto max-w-7xl w-full px-4 py-14 sm:px-6 lg:px-8 space-y-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-7">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#181816]">
              One closed loop from report to confirmed return
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#52504B] max-w-2xl">
              Every lost or found submission flows through automated candidate scoring, private
              clue verification, and dual-sided closure so resolved items stay off active feeds.
            </p>
          </div>
          <div className="lg:col-span-5 grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl border border-[#DFDBD2] bg-white p-3.5">
              <p className="font-mono text-2xl font-bold text-[#0D5C57] tabular-nums">
                {platformStats.itemsReported}
              </p>
              <p className="mt-0.5 text-xs font-semibold text-[#181816]">Items Reported</p>
            </div>
            <div className="rounded-xl border border-[#DFDBD2] bg-white p-3.5">
              <p className="font-mono text-2xl font-bold text-[#0369A1] tabular-nums">
                {platformStats.itemsMatched}
              </p>
              <p className="mt-0.5 text-xs font-semibold text-[#181816]">Items Matched</p>
            </div>
            <div className="rounded-xl border border-[#DFDBD2] bg-white p-3.5">
              <p className="font-mono text-2xl font-bold text-[#15803D] tabular-nums">
                {platformStats.itemsRecovered}
              </p>
              <p className="mt-0.5 text-xs font-semibold text-[#181816]">Items Recovered</p>
            </div>
          </div>
        </div>

        {/* 4-Stage Pipeline Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 rounded-xl border border-[#DFDBD2] bg-white divide-y sm:divide-y-0 sm:divide-x divide-[#EFECE4] overflow-hidden">
          {[
            {
              title: 'Report with any details',
              desc: 'Upload a photo, type what you remember, or both. Sensitive numbers are redacted automatically.',
              cta: 'Post an item',
              to: currentUser ? '/report-lost' : '/signup',
            },
            {
              title: 'AI + deterministic match',
              desc: 'Scores category, Gemini/TF-IDF cosine text similarity, Jaccard title overlap, GPS, date, and color.',
              cta: 'View match queue',
              to: currentUser ? '/matches' : '/login',
            },
            {
              title: 'Verify hidden clues',
              desc: 'Seekers answer private distinguishing marks. Finders compare side-by-side before approving.',
              cta: 'Open registry',
              to: '/browse',
            },
            {
              title: 'Unlock & mark recovered',
              desc: 'Approval issues a handoff code and unlocks custody location; confirming return closes both reports.',
              cta: 'Open dashboard',
              to: currentUser ? '/dashboard' : '/login',
            },
          ].map((stage) => (
            <div key={stage.title} className="p-5 flex flex-col justify-between gap-4">
              <div>
                <h3 className="font-display text-base font-bold text-[#181816]">{stage.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#57534E]">{stage.desc}</p>
              </div>
              <Link
                to={stage.to}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D5C57] hover:underline"
              >
                {stage.cta}
                <ArrowRight className="h-3.5 w-3.5" weight="bold" />
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Recent Property Registry Preview */}
      <section id="recent-items" className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8 w-full">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-[#181816]">
              Recent Property Registry
            </h2>
            <p className="mt-1 text-sm text-[#57534E]">
              Click any item to inspect details, claim a found item, or report that you found a lost one.
            </p>
          </div>
          <Button asChild variant="outline">
            <Link to="/browse">
              <MagnifyingGlass className="h-4 w-4" weight="bold" />
              Browse Full Registry
            </Link>
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {recentItems.map((item) => (
            <ItemCard key={item.id} item={item} onViewDetails={setSelectedItem} />
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-[#DFDBD2] bg-white">
        <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-4 px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <BrandLogo to="/" />
            <span className="hidden sm:inline text-xs text-[#78756E]">
              Campus &amp; Community Property Recovery
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-[#52504B]">
            <Link to="/browse" className="hover:text-[#0D5C57]">
              Property Registry
            </Link>
            <Link to="/report-lost" className="hover:text-[#0D5C57]">
              Report Lost
            </Link>
            <Link to="/report-found" className="hover:text-[#0D5C57]">
              Report Found
            </Link>
            <Link to="/matches" className="hover:text-[#0D5C57]">
              AI Matches
            </Link>
            <span className="inline-flex items-center gap-1 text-[#15803D]">
              <CheckCircle className="h-3.5 w-3.5" weight="fill" />
              Privacy Protected
            </span>
          </div>
        </div>
      </footer>

      <ItemDetailModal item={selectedItem} onClose={() => setSelectedItem(null)} />
    </div>
  );
}
