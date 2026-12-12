import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Edit3,
  FilePlus2,
  FolderKanban,
  Sparkles,
  Trash2,
} from 'lucide-react';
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
      description: `"${item.title}" is now resolved.`,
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
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">My Reports</h1>
            <p className="mt-1 text-sm text-slate-500">
              Edit reports (automatically recalculates AI matches), mark recovered, or inspect
              matches.
            </p>
          </div>
          <div className="flex gap-2">
            <Button asChild size="sm">
              <Link to="/report-lost">
                <FilePlus2 className="h-4 w-4" />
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
                'rounded-xl px-4 py-2 text-xs font-semibold transition-colors',
                tab === t.key
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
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
              return (
                <ItemCard
                  key={item.id}
                  item={item}
                  footerAction={
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-500">AI Matches:</span>
                        {count > 0 ? (
                          <Link
                            to="/matches"
                            className="inline-flex items-center gap-1 font-bold text-indigo-600 hover:underline"
                          >
                            <Sparkles className="h-3.5 w-3.5" />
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
                          <Edit3 className="h-3.5 w-3.5" />
                          Edit
                        </Button>
                        {item.status !== 'recovered' && (
                          <Button
                            size="sm"
                            variant="success"
                            className="flex-1"
                            onClick={() => handleMarkRecovered(item)}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Recovered
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label="Delete report"
                          className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                          onClick={() => setDeletingItem(item)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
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
            icon={FolderKanban}
            title="No reports in this category"
            description="Create a lost or found item report to start automatic AI matching."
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
        description="Saving changes automatically recalculates AI match scores."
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
          <p className="text-sm text-slate-600">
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
