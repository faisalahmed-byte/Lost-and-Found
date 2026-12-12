import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Compass, FilePlus2, RotateCcw, Search } from 'lucide-react';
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
      .filter((item) => (categoryFilter === 'all' ? true : item.category === categoryFilter))
      .filter((item) => (loc ? item.location.toLowerCase().includes(loc) : true))
      .filter((item) => {
        if (!q) return true;
        return (
          item.title.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.brand.toLowerCase().includes(q) ||
          item.color.toLowerCase().includes(q) ||
          item.location.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const diff = new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        return sortBy === 'latest' ? diff : -diff;
      });
  }, [items, query, typeFilter, categoryFilter, locationFilter, sortBy]);

  const resetFilters = () => {
    setQuery('');
    setTypeFilter('all');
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
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
              Browse Lost &amp; Found Items
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Search active community reports. Private identifying clues remain protected.
            </p>
          </div>
          <div className="flex gap-2">
            <Button asChild size="sm">
              <Link to="/report-lost">
                <FilePlus2 className="h-4 w-4" />
                Report Lost
              </Link>
            </Button>
            <Button asChild variant="secondary" size="sm">
              <Link to="/report-found">Report Found</Link>
            </Button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-card space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="relative lg:col-span-2">
              <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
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
              className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
            >
              <option value="all">All Types (Lost &amp; Found)</option>
              <option value="lost">Lost Items Only</option>
              <option value="found">Found Items Only</option>
            </select>

            <select
              aria-label="Filter by Category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
            >
              <option value="all">All Categories</option>
              {ITEM_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              aria-label="Sort order"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'latest' | 'oldest')}
              className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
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

            <div className="flex items-center gap-3 text-xs text-slate-500">
              <span>
                Showing <strong className="text-slate-800">{filteredItems.length}</strong> reports
              </span>
              {(query || typeFilter !== 'all' || categoryFilter !== 'all' || locationFilter) && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Filters
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Grid */}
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
            description="Try adjusting your search keywords, category, or location filters."
            action={
              <Button variant="outline" onClick={resetFilters}>
                Clear All Filters
              </Button>
            }
          />
        )}
      </div>

      <ItemDetailModal item={selectedItem} onClose={() => setSelectedItem(null)} />
    </AppLayout>
  );
}
