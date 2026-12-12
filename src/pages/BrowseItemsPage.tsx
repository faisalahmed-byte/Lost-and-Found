import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowCounterClockwise, Compass, FilePlus, MagnifyingGlass } from '@phosphor-icons/react';
import { ItemCard } from '@/components/items/ItemCard';
import { ItemDetailModal } from '@/components/items/ItemDetailModal';
import { AppLayout } from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import { ItemCardSkeleton } from '@/components/ui/skeleton';
import { useApp } from '@/context/AppContext';
import { ITEM_CATEGORIES, type ItemReport } from '@/types';

export function BrowseItemsPage() {
  const { items, isLoading } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const [typeFilter, setTypeFilter] = useState<'all' | 'lost' | 'found'>(
    (searchParams.get('type') as 'all' | 'lost' | 'found') || 'all'
  );
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'matched' | 'recovered'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [locationFilter, setLocationFilter] = useState<string>('');
  const [sortBy, setSortBy] = useState<'latest' | 'oldest'>('latest');
  const [selectedItem, setSelectedItem] = useState<ItemReport | null>(null);

  useEffect(() => {
    const qParam = searchParams.get('q');
    const typeParam = searchParams.get('type');
    if (qParam !== null) setQuery(qParam);
    if (typeParam === 'lost' || typeParam === 'found' || typeParam === 'all') {
      setTypeFilter(typeParam);
    }
  }, [searchParams]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    const loc = locationFilter.trim().toLowerCase();

    return items
      .filter((item) => item.status !== 'removed')
      .filter((item) => (typeFilter === 'all' ? true : item.item_type === typeFilter))
      .filter((item) => (statusFilter === 'all' ? true : item.status === statusFilter))
      .filter((item) => (categoryFilter === 'all' ? true : item.category === categoryFilter))
      .filter((item) => (loc ? item.location.toLowerCase().includes(loc) : true))
      .filter((item) => {
        if (!q) return true;
        return (
          item.title.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.brand.toLowerCase().includes(q) ||
          item.color.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          item.location.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const diff = new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        return sortBy === 'latest' ? diff : -diff;
      });
  }, [items, query, typeFilter, statusFilter, categoryFilter, locationFilter, sortBy]);

  const resetFilters = () => {
    setQuery('');
    setTypeFilter('all');
    setStatusFilter('all');
    setCategoryFilter('all');
    setLocationFilter('');
    setSortBy('latest');
    setSearchParams({});
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#181816]">
              Property Registry
            </h1>
            <p className="mt-1 text-sm text-[#57534E]">
              Browse active lost and found items. Click any item to claim or report a match.
            </p>
          </div>
          <div className="flex gap-2">
            <Button asChild size="sm">
              <Link to="/report-lost">
                <FilePlus className="h-4 w-4" weight="bold" />
                Report Lost
              </Link>
            </Button>
            <Button asChild variant="secondary" size="sm">
              <Link to="/report-found">Report Found</Link>
            </Button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="rounded-xl border border-[#DFDBD2] bg-white p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <div className="relative lg:col-span-2">
              <MagnifyingGlass className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#78756E]" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search item name, brand, color, keywords..."
                className="pl-9"
              />
            </div>

            <select
              aria-label="Filter by Lost or Found"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'all' | 'lost' | 'found')}
              className="h-10 rounded-lg border border-[#D5D0C5] bg-white px-3 text-sm text-[#181816] focus:border-[#0D5C57] focus:outline-none"
            >
              <option value="all">All Types (Lost &amp; Found)</option>
              <option value="lost">Lost Items Only</option>
              <option value="found">Found Items Only</option>
            </select>

            <select
              aria-label="Filter by Category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-10 rounded-lg border border-[#D5D0C5] bg-white px-3 text-sm text-[#181816] focus:border-[#0D5C57] focus:outline-none"
            >
              <option value="all">All Categories</option>
              {ITEM_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by Status"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'all' | 'active' | 'matched' | 'recovered')
              }
              className="h-10 rounded-lg border border-[#D5D0C5] bg-white px-3 text-sm text-[#181816] focus:border-[#0D5C57] focus:outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active Only</option>
              <option value="matched">Verified / Matched</option>
              <option value="recovered">Recovered</option>
            </select>

            <select
              aria-label="Sort order"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'latest' | 'oldest')}
              className="h-10 rounded-lg border border-[#D5D0C5] bg-white px-3 text-sm text-[#181816] focus:border-[#0D5C57] focus:outline-none"
            >
              <option value="latest">Sort: Latest First</option>
              <option value="oldest">Sort: Oldest First</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="w-full sm:w-72">
              <Input
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
                placeholder="Filter by location (e.g., Library, Quad)..."
                className="h-9 text-xs"
              />
            </div>

            <div className="flex items-center gap-3 text-xs text-[#57534E]">
              <span className="tabular-nums">
                Showing <strong className="text-[#181816]">{filteredItems.length}</strong>{' '}
                report(s)
              </span>
              {(query ||
                typeFilter !== 'all' ||
                statusFilter !== 'all' ||
                categoryFilter !== 'all' ||
                locationFilter) && (
                <Button variant="ghost" size="sm" onClick={resetFilters} className="h-8 text-xs">
                  <ArrowCounterClockwise className="h-3.5 w-3.5" weight="bold" />
                  Reset Filters
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Results */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, idx) => (
              <ItemCardSkeleton key={idx} />
            ))}
          </div>
        ) : filteredItems.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredItems.map((item) => (
              <ItemCard key={item.id} item={item} onViewDetails={setSelectedItem} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Compass}
            title="No matching items found"
            description="Try clearing your filters or submit a new report so our matching engine notifies you when a match is posted."
            action={
              <Button variant="outline" onClick={resetFilters}>
                Reset Filters
              </Button>
            }
          />
        )}
      </div>

      <ItemDetailModal item={selectedItem} onClose={() => setSelectedItem(null)} />
    </AppLayout>
  );
}
