import { Link } from 'react-router-dom';
import { Calendar, Lock, MapPin, ShieldCheck, Sparkles, Tag, User } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { useApp } from '@/context/AppContext';
import { maskDisplayName, redactSensitiveDetails } from '@/lib/privacy';
import { formatDate } from '@/lib/utils';
import type { ItemReport } from '@/types';

interface ItemDetailModalProps {
  item: ItemReport | null;
  onClose: () => void;
}

export function ItemDetailModal({ item, onClose }: ItemDetailModalProps) {
  const { currentUser } = useApp();
  if (!item) return null;

  const isOwnerOrAdmin =
    currentUser?.id === item.user_id || currentUser?.role === 'admin';

  return (
    <Modal
      open={Boolean(item)}
      onClose={onClose}
      title={item.title}
      description={`${item.item_type === 'lost' ? 'Lost Item Report' : 'Found Item Report'} • ${item.category}`}
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-5">
        {item.image_url && (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 max-h-72">
            <img
              src={item.image_url}
              alt={item.title}
              className="h-full w-full max-h-72 object-contain mx-auto"
            />
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={item.item_type === 'lost' ? 'lost' : 'found'}>
            {item.item_type === 'lost' ? 'Lost Item' : 'Found Item'}
          </Badge>
          <Badge variant="secondary">
            <Tag className="h-3 w-3" />
            {item.category}
          </Badge>
          <Badge variant={item.status === 'recovered' ? 'success' : 'default'} className="capitalize">
            Status: {item.status}
          </Badge>
        </div>

        <div className="space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Description
          </h4>
          <p className="text-sm leading-relaxed text-slate-700">
            {redactSensitiveDetails(item.description)}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 border border-slate-100 text-sm">
          <div className="flex items-start gap-2.5">
            <MapPin className="h-4 w-4 text-indigo-600 mt-0.5 shrink-0" />
            <div>
              <p className="text-xs text-slate-400 font-medium">Location</p>
              <p className="font-semibold text-slate-800">{item.location}</p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <Calendar className="h-4 w-4 text-indigo-600 mt-0.5 shrink-0" />
            <div>
              <p className="text-xs text-slate-400 font-medium">
                {item.item_type === 'lost' ? 'Date Lost' : 'Date Found'}
              </p>
              <p className="font-semibold text-slate-800">{formatDate(item.item_date)}</p>
            </div>
          </div>
          {item.color && (
            <div>
              <p className="text-xs text-slate-400 font-medium">Color</p>
              <p className="font-semibold text-slate-800">{item.color}</p>
            </div>
          )}
          {item.brand && (
            <div>
              <p className="text-xs text-slate-400 font-medium">Brand</p>
              <p className="font-semibold text-slate-800">{item.brand}</p>
            </div>
          )}
          <div className="flex items-start gap-2.5 sm:col-span-2">
            <User className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
            <div>
              <p className="text-xs text-slate-400 font-medium">Reported By (Privacy Protected)</p>
              <p className="font-semibold text-slate-800">
                {isOwnerOrAdmin
                  ? item.owner_profile?.full_name || 'You'
                  : maskDisplayName(item.owner_profile?.full_name)}
              </p>
            </div>
          </div>
        </div>

        {/* Privacy-protected distinguishing features */}
        <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-4">
          <div className="flex items-center gap-2 text-xs font-bold text-indigo-800">
            {isOwnerOrAdmin ? (
              <ShieldCheck className="h-4 w-4" />
            ) : (
              <Lock className="h-4 w-4" />
            )}
            <span>Distinguishing Ownership Clues</span>
          </div>
          {isOwnerOrAdmin ? (
            <p className="mt-1.5 text-sm text-indigo-950">
              {item.distinguishing_features || 'No hidden distinguishing features specified.'}
            </p>
          ) : (
            <p className="mt-1.5 text-xs text-indigo-800 leading-relaxed">
              Hidden by default to protect rightful ownership. If you recognize this item, submit a
              matching report or request ownership verification on the AI Matches page.
            </p>
          )}
        </div>

        <div className="flex flex-wrap justify-end gap-2.5 pt-2">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          {item.status === 'active' && (
            <Button asChild onClick={onClose}>
              <Link to={item.item_type === 'lost' ? '/report-found' : '/report-lost'}>
                <Sparkles className="h-4 w-4" />
                {item.item_type === 'lost' ? 'I Found This Item' : 'Claim / Report Lost Match'}
              </Link>
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}
