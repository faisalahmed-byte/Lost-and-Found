import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  FileText,
  Handshake,
  Lock,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { ItemCard } from '@/components/items/ItemCard';
import { ItemDetailModal } from '@/components/items/ItemDetailModal';
import { BrandLogo } from '@/components/layout/BrandLogo';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useApp } from '@/context/AppContext';
import type { ItemReport } from '@/types';

export function LandingPage() {
  const { items, platformStats, currentUser, isDemoMode } = useApp();
  const [selectedItem, setSelectedItem] = useState<ItemReport | null>(null);

  const recentItems = items.filter((i) => i.status !== 'removed').slice(0, 6);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <BrandLogo to="/" />

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#how-it-works" className="hover:text-indigo-600 transition-colors">
              How It Works
            </a>
            <a href="#recent-items" className="hover:text-indigo-600 transition-colors">
              Recent Items
            </a>
            <a href="#stats" className="hover:text-indigo-600 transition-colors">
              Impact Stats
            </a>
            <Link to="/browse" className="hover:text-indigo-600 transition-colors">
              Browse All
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            {isDemoMode && (
              <Badge variant="warning" className="hidden sm:inline-flex">
                Demo Ready
              </Badge>
            )}
            {currentUser ? (
              <Button asChild size="sm">
                <Link to="/dashboard">
                  Go to Dashboard
                  <ArrowRight className="h-4 w-4" />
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

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200/70 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1.5 text-xs font-semibold text-indigo-700">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Lost something? Let AI help you find it.</span>
              </div>

              <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-[54px] lg:leading-[1.1]">
                Lost something?{' '}
                <span className="text-indigo-600">Let&apos;s bring it back.</span>
              </h1>

              <p className="text-lg leading-relaxed text-slate-600 max-w-xl">
                AI-powered lost and found platform that connects lost belongings with their
                rightful owners through semantic matching, location proximity, and privacy-first
                ownership verification.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <Button asChild size="lg" className="shadow-soft">
                  <Link to={currentUser ? '/report-lost' : '/signup'}>
                    Report Lost Item
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild variant="secondary" size="lg">
                  <Link to="/browse?type=found">
                    <Compass className="h-4 w-4" />
                    Browse Found Items
                  </Link>
                </Button>
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-3 text-xs font-medium text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  Privacy-protected clues
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-indigo-600" />
                  Weighted 6-factor AI matching
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="h-4 w-4 text-sky-600" />
                  Verified handover workflow
                </span>
              </div>
            </div>

            {/* Hero Illustration: Lost <-> AI Engine <-> Found */}
            <div className="lg:col-span-6">
              <div className="relative rounded-3xl border border-slate-200/80 bg-slate-50/80 p-6 sm:p-8 shadow-soft">
                <div className="flex items-center justify-between mb-5">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-bold text-indigo-700 border border-indigo-100 shadow-sm">
                    <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
                    Live AI Match Preview
                  </span>
                  <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 border border-emerald-200">
                    94% Excellent Match
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="rounded-2xl border border-rose-200/80 bg-white p-4 shadow-sm">
                    <Badge variant="lost" className="mb-2">
                      Lost Report
                    </Badge>
                    <p className="text-sm font-bold text-slate-900">
                      AirPods Pro in Brown Leather Case
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Central Science Library, 2nd Floor
                    </p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                        Electronics
                      </span>
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                        Apple • Brown
                      </span>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-sky-200/80 bg-white p-4 shadow-sm">
                    <Badge variant="found" className="mb-2">
                      Found Report
                    </Badge>
                    <p className="text-sm font-bold text-slate-900">
                      AirPods Pro in Dark Brown Sleeve
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Central Science Library Study Hall
                    </p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      <span className="rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                        Held at Security Desk
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 rounded-2xl border border-indigo-100 bg-white p-4 space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                    <span>AI Match Reasons</span>
                    <span className="text-indigo-600">Auto-notified both users</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      'Same Category (25%)',
                      'Semantic Description Match (30%)',
                      'Nearby GPS Location (15%)',
                      'Same Date (10%)',
                    ].map((chip) => (
                      <span
                        key={chip}
                        className="rounded-lg bg-indigo-50 px-2.5 py-1 text-[11px] font-medium text-indigo-700"
                      >
                        {chip}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <Badge className="mb-3">Simple 3-Step Workflow</Badge>
          <h2 className="text-3xl font-extrabold tracking-tight text-slate-900">
            How LostAndFound Works
          </h2>
          <p className="mt-2.5 text-slate-600">
            From submitting a report to verifying ownership safely, every step is streamlined.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              step: '01',
              icon: FileText,
              title: 'Report an item',
              desc: 'Submit a lost or found report with photos, location, date, and private distinguishing clues.',
            },
            {
              step: '02',
              icon: Sparkles,
              title: 'AI finds matches',
              desc: 'Our weighted matching engine compares category, semantic meaning, location proximity, date, color, and brand.',
            },
            {
              step: '03',
              icon: Handshake,
              title: 'Connect and recover',
              desc: 'Verify true ownership securely through private clues before unlocking custody details and marking recovered.',
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <Card key={card.step} className="relative overflow-hidden">
                <CardContent className="pt-6 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="text-2xl font-extrabold text-slate-200">{card.step}</span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">{card.title}</h3>
                  <p className="text-sm leading-relaxed text-slate-600">{card.desc}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Statistics Section */}
      <section id="stats" className="border-y border-slate-200/80 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-center">
            <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-6">
              <p className="text-4xl font-extrabold text-indigo-600">
                {platformStats.itemsReported}
              </p>
              <p className="mt-1.5 text-sm font-semibold text-slate-700">Items Reported</p>
              <p className="mt-0.5 text-xs text-slate-500">
                {isDemoMode ? 'Live Demo Dataset' : 'Active Database Records'}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-6">
              <p className="text-4xl font-extrabold text-sky-600">
                {platformStats.itemsMatched}
              </p>
              <p className="mt-1.5 text-sm font-semibold text-slate-700">Items Matched</p>
              <p className="mt-0.5 text-xs text-slate-500">
                Identified by 6-factor AI scoring
              </p>
            </div>
            <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-6">
              <p className="text-4xl font-extrabold text-emerald-600">
                {platformStats.itemsRecovered}
              </p>
              <p className="mt-1.5 text-sm font-semibold text-slate-700">Items Recovered</p>
              <p className="mt-0.5 text-xs text-slate-500">
                Verified and safely returned
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Recent Lost & Found Items */}
      <section id="recent-items" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 w-full">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
              Recent Lost &amp; Found Items
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Sensitive serial numbers and ownership clues are automatically hidden.
            </p>
          </div>
          <Button asChild variant="outline">
            <Link to="/browse">
              <Search className="h-4 w-4" />
              Explore Marketplace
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
      <footer className="mt-auto border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-4 px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <BrandLogo to="/" />
            <span className="hidden sm:inline text-xs text-slate-400">
              • &ldquo;Lost something? Let AI help you find it.&rdquo;
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-slate-500">
            <Link to="/browse" className="hover:text-indigo-600">
              Browse Items
            </Link>
            <Link to="/report-lost" className="hover:text-indigo-600">
              Report Lost
            </Link>
            <Link to="/report-found" className="hover:text-indigo-600">
              Report Found
            </Link>
            <Link to="/matches" className="hover:text-indigo-600">
              AI Matches
            </Link>
            <span className="inline-flex items-center gap-1 text-emerald-600">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Privacy Protected
            </span>
          </div>
        </div>
      </footer>

      <ItemDetailModal item={selectedItem} onClose={() => setSelectedItem(null)} />
    </div>
  );
}
