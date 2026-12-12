import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarBlank,
  GitMerge,
  Lock,
  MapPin,
  ShieldCheck,
  Tag,
  User,
} from '@phosphor-icons/react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { useApp } from '@/context/AppContext';
import { useToast } from '@/context/ToastContext';
import { maskDisplayName, redactSensitiveDetails } from '@/lib/privacy';
import { formatDate } from '@/lib/utils';
import type { ItemReport } from '@/types';

interface ItemDetailModalProps {
  item: ItemReport | null;
  onClose: () => void;
}

export function ItemDetailModal({ item, onClose }: ItemDetailModalProps) {
  const { currentUser, items, linkExistingMatch } = useApp();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [selectedMyItemId, setSelectedMyItemId] = useState('');
  const [linking, setLinking] = useState(false);

  if (!item) return null;

  const isOwner = currentUser?.id === item.user_id;
  const isOwnerOrAdmin = isOwner || currentUser?.role === 'admin';

  // Counterpart reports owned by the current user for 1-click closed-loop linking
  const myCounterparts = currentUser
    ? items.filter(
        (i) =>
          i.user_id === currentUser.id &&
          i.status === 'active' &&
          i.item_type !== item.item_type
      )
    : [];

  const handleDirectLink = async () => {
    const targetId = selectedMyItemId || myCounterparts[0]?.id;
    if (!targetId) return;

    setLinking(true);
    const lostId = item.item_type === 'lost' ? item.id : targetId;
    const foundId = item.item_type === 'found' ? item.id : targetId;
    const res = await linkExistingMatch(lostId, foundId);
    setLinking(false);

    if (res.error || !res.match) {
      toast({ title: 'Could not link items', description: res.error, variant: 'error' });
      return;
    }

    toast({
      title: 'Match Linked',
      description: 'Proceeding to ownership verification.',
      variant: 'success',
    });
    onClose();
    navigate(`/matches/${res.match.id}`);
  };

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
          <div className="overflow-hidden rounded-xl border border-[#DFDBD2] bg-[#F6F4EF] max-h-72">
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
            <Tag className="h-3 w-3" weight="bold" />
            {item.category}
          </Badge>
          <Badge
            variant={
              item.status === 'recovered'
                ? 'success'
                : item.status === 'matched'
                ? 'warning'
                : 'default'
            }
            className="capitalize"
          >
            Status: {item.status}
          </Badge>
        </div>

        <div className="space-y-1.5">
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#78756E]">
            Description
          </h4>
          <p className="text-sm leading-relaxed text-[#2E2C28]">
            {redactSensitiveDetails(item.description)}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl bg-[#F6F4EF] p-4 border border-[#E6E2D8] text-sm">
          <div className="flex items-start gap-2.5">
            <MapPin className="h-4 w-4 text-[#0D5C57] mt-0.5 shrink-0" weight="bold" />
            <div>
              <p className="text-xs text-[#78756E] font-medium">Location</p>
              <p className="font-semibold text-[#181816]">{item.location}</p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <CalendarBlank className="h-4 w-4 text-[#0D5C57] mt-0.5 shrink-0" weight="bold" />
            <div>
              <p className="text-xs text-[#78756E] font-medium">
                {item.item_type === 'lost' ? 'Date Lost' : 'Date Found'}
              </p>
              <p className="font-semibold text-[#181816] tabular-nums">
                {formatDate(item.item_date)}
              </p>
            </div>
          </div>
          {item.color && (
            <div>
              <p className="text-xs text-[#78756E] font-medium">Color</p>
              <p className="font-semibold text-[#181816]">{item.color}</p>
            </div>
          )}
          {item.brand && (
            <div>
              <p className="text-xs text-[#78756E] font-medium">Brand</p>
              <p className="font-semibold text-[#181816]">{item.brand}</p>
            </div>
          )}
          <div className="flex items-start gap-2.5 sm:col-span-2 pt-2 border-t border-[#DFDBD2]">
            <User className="h-4 w-4 text-[#78756E] mt-0.5 shrink-0" weight="bold" />
            <div>
              <p className="text-xs text-[#78756E] font-medium">Reported By (Privacy Protected)</p>
              <p className="font-semibold text-[#181816]">
                {isOwnerOrAdmin
                  ? item.owner_profile?.full_name || 'You'
                  : maskDisplayName(item.owner_profile?.full_name)}
              </p>
            </div>
          </div>
        </div>

        {/* Privacy-protected distinguishing features */}
        <div className="rounded-xl border border-[#B8DDD9] bg-[#E7F3F2]/60 p-4">
          <div className="flex items-center gap-2 text-xs font-bold text-[#0D5C57]">
            {isOwnerOrAdmin ? (
              <ShieldCheck className="h-4 w-4" weight="bold" />
            ) : (
              <Lock className="h-4 w-4" weight="bold" />
            )}
            <span>Distinguishing Ownership Clues</span>
          </div>
          {isOwnerOrAdmin ? (
            <p className="mt-1.5 text-sm text-[#181816]">
              {item.distinguishing_features || 'No hidden distinguishing features specified.'}
            </p>
          ) : (
            <p className="mt-1.5 text-xs text-[#2E4F4C] leading-relaxed">
              Hidden by default to protect rightful ownership. Claim this item or link your report
              below to prove ownership privately.
            </p>
          )}
        </div>

        {/* 1-Click Link with Existing User Report */}
        {item.status === 'active' && !isOwner && myCounterparts.length > 0 && (
          <div className="rounded-xl border border-[#DFDBD2] bg-[#FAF9F6] p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-[#181816]">
              <GitMerge className="h-4 w-4 text-[#0D5C57]" weight="bold" />
              <span>Link Directly with Your Existing Report</span>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <select
                aria-label="Select your report to link"
                value={selectedMyItemId || myCounterparts[0].id}
                onChange={(e) => setSelectedMyItemId(e.target.value)}
                className="flex-1 h-9 rounded-lg border border-[#D5D0C5] bg-white px-3 text-xs font-medium text-[#181816]"
              >
                {myCounterparts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title} ({c.category})
                  </option>
                ))}
              </select>
              <Button size="sm" onClick={handleDirectLink} disabled={linking}>
                {linking ? 'Linking...' : 'Link & Verify Ownership'}
                <ArrowRight className="h-3.5 w-3.5" weight="bold" />
              </Button>
            </div>
          </div>
        )}

        <div className="flex flex-wrap justify-end gap-2.5 pt-2">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          {item.status === 'active' && !isOwner && (
            <Button asChild onClick={onClose}>
              <Link
                to={
                  item.item_type === 'lost'
                    ? `/report-found?forLostId=${encodeURIComponent(item.id)}`
                    : `/report-lost?claimFor=${encodeURIComponent(item.id)}`
                }
              >
                {item.item_type === 'lost' ? 'I Found This Item' : 'Claim / Report Matching Loss'}
                <ArrowRight className="h-4 w-4" weight="bold" />
              </Link>
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}
