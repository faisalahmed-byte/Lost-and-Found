import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle,
  FilePlus,
  FolderOpen,
  GitMerge,
  PencilSimple,
  Trash,
} from '@phosphor-icons/react';
import { ItemCard } from '@/components/items/ItemCard';
import { ItemForm } from '@/components/items/ItemForm';
import { AppLayout } from '@/components/layout/AppLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Modal } from '@/components/ui/modal';
import { useApp } from '@/context/AppContext';
import { useToast } from '@/context/ToastContext';
import { cn } from '@/lib/utils';
import type { ItemReport } from '@/types';

type ReportTab = 'all' | 'lost' | 'found' | 'active' | 'matched' | 'recovered';

export function MyReportsPage() {
  const { currentUser, items, matches, deleteReport, markItemRecovered } = useApp();
  const { toast } = useToast();

  const [tab, setTab] = useState<ReportTab>('all');
  const [editingItem, setEditingItem] = useState<ItemReport | null>(null);
  const [deletingItem, setDeletingItem] = useState<ItemReport | null>(null);

  const myItems = useMemo(
    () => items.filter((i) => i.user_id === currentUser?.id && i.status !== 'removed'),
    [items, currentUser]
  );

  const itemMatchCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const m of matches) {
      if (m.status === 'dismissed') continue;
      map.set(m.lost_item_id, (map.get(m.lost_item_id) ?? 0) + 1);
      map.set(m.found_item_id, (map.get(m.found_item_id) ?? 0) + 1);
    }
    return map;
  }, [matches]);

  const filtered = useMemo(() => {
    return myItems.filter((item) => {
      if (tab === 'lost') return item.item_type === 'lost';
      if (tab === 'found') return item.item_type === 'found';
      if (tab === 'active') return item.status === 'active';
      if (tab === 'matched') return (itemMatchCounts.get(item.id) ?? 0) > 0;
      if (tab === 'recovered') return item.status === 'recovered';
      return true;
    });
  }, [myItems, tab, itemMatchCounts]);

  const handleMarkRecovered = async (item: ItemReport) => {
    const { error } = await markItemRecovered(item.id);
    if (error) {
      toast({ title: 'Error', description: error, variant: 'error' });
      return;
    }
    toast({
      title: 'Marked as Recovered!',
      description: `"${item.title}" and its linked match are now closed.`,
      variant: 'success',
    });
  };

  const confirmDelete = async () => {
    if (!deletingItem) return;
    const { error } = await deleteReport(deletingItem.id);
    setDeletingItem(null);
    if (error) {
      toast({ title: 'Delete Failed', description: error, variant: 'error' });
      return;
    }
    toast({ title: 'Report Deleted', variant: 'info' });
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#181816]">
              My Reports
            </h1>
            <p className="mt-1 text-sm text-[#57534E]">
              Edit reports (automatically recalculates match scores), mark recovered, or inspect
              matches.
            </p>
          </div>
          <div className="flex gap-2">
            <Button asChild size="sm">
              <Link to="/report-lost">
                <FilePlus className="h-4 w-4" weight="bold" />
                Report Lost
              </Link>
            </Button>
            <Button asChild size="sm" variant="secondary">
              <Link to="/report-found">Report Found</Link>
            </Button>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex flex-wrap gap-2">
          {(
            [
              { key: 'all', label: 'All Reports' },
              { key: 'lost', label: 'My Lost Items' },
              { key: 'found', label: 'My Found Items' },
              { key: 'active', label: 'Active' },
              { key: 'matched', label: 'Matched' },
              { key: 'recovered', label: 'Resolved' },
            ] as const
          ).map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={cn(
                'rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer',
                tab === t.key
                  ? 'bg-[#0D5C57] text-white'
                  : 'bg-white text-[#52504B] border border-[#DFDBD2] hover:bg-[#FAF9F6]'
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        {filtered.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((item) => {
              const count = itemMatchCounts.get(item.id) ?? 0;
              const itemMatches = matches.filter(
                (m) => (m.lost_item_id === item.id || m.found_item_id === item.id) && m.status !== 'dismissed'
              );
              const hasVerifiedMatch = itemMatches.some((m) => m.status === 'verified');
              const hasPendingOnly = itemMatches.length > 0 && !hasVerifiedMatch;
              const canMarkRecovered =
                item.status !== 'recovered' &&
                (!hasPendingOnly || currentUser?.role === 'admin');
              return (
                <ItemCard
                  key={item.id}
                  item={item}
                  footerAction={
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[#57534E]">AI Matches:</span>
                        {count > 0 ? (
                          <Link
                            to="/matches"
                            className="inline-flex items-center gap-1 font-bold text-[#0D5C57] hover:underline tabular-nums"
                          >
                            <GitMerge className="h-3.5 w-3.5" weight="bold" />
                            {count} Match{count > 1 ? 'es' : ''}
                          </Link>
                        ) : (
                          <Badge variant="secondary">No matches yet</Badge>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          className="flex-1"
                          onClick={() => setEditingItem(item)}
                        >
                          <PencilSimple className="h-3.5 w-3.5" weight="bold" />
                          Edit
                        </Button>
                        {canMarkRecovered && (
                          <Button
                            size="sm"
                            variant="success"
                            className="flex-1"
                            onClick={() => handleMarkRecovered(item)}
                          >
                            <CheckCircle className="h-3.5 w-3.5" weight="fill" />
                            Recovered
                          </Button>
                        )}
                        {item.status !== 'recovered' && hasPendingOnly && currentUser?.role !== 'admin' && (
                          <Button asChild size="sm" variant="secondary" className="flex-1">
                            <Link to={`/matches/${itemMatches[0].id}`}>Verify First</Link>
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label="Delete report"
                          className="text-[#B93815] hover:bg-[#FEF1EC] hover:text-[#9A2D10]"
                          onClick={() => setDeletingItem(item)}
                        >
                          <Trash className="h-3.5 w-3.5" weight="bold" />
                        </Button>
                      </div>
                    </div>
                  }
                />
              );
            })}
          </div>
        ) : (
          <EmptyState
            icon={FolderOpen}
            title="No reports in this category"
            description="Create a lost or found item report to start automatic matching."
            action={
              <Button asChild>
                <Link to="/report-lost">Create Report</Link>
              </Button>
            }
          />
        )}
      </div>

      {/* Edit Modal */}
      <Modal
        open={Boolean(editingItem)}
        onClose={() => setEditingItem(null)}
        title="Edit Report"
        description="Saving changes automatically recalculates match scores."
        maxWidthClass="max-w-3xl"
      >
        {editingItem && (
          <ItemForm
            itemType={editingItem.item_type}
            initialItem={editingItem}
            submitLabel="Save & Recalculate Matches"
            onSuccess={() => setEditingItem(null)}
            onCancel={() => setEditingItem(null)}
          />
        )}
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        open={Boolean(deletingItem)}
        onClose={() => setDeletingItem(null)}
        title="Delete Report?"
        description="This permanently removes the report and its associated match records."
      >
        <div className="space-y-4">
          <p className="text-sm text-[#52504B]">
            Are you sure you want to delete <strong>{deletingItem?.title}</strong>?
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDeletingItem(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={confirmDelete}>
              Delete Permanently
            </Button>
          </div>
        </div>
      </Modal>
    </AppLayout>
  );
}
