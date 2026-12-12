import { CalendarBlank, CheckCircle, MapPin, ShieldCheck, Tag } from '@phosphor-icons/react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { redactSensitiveDetails } from '@/lib/privacy';
import { cn, formatDate } from '@/lib/utils';
import type { ItemReport } from '@/types';

interface ItemCardProps {
  item: ItemReport;
  onViewDetails?: (item: ItemReport) => void;
  footerAction?: React.ReactNode;
  className?: string;
}

export function ItemCard({ item, onViewDetails, footerAction, className }: ItemCardProps) {
  const safeDescription = redactSensitiveDetails(item.description);

  return (
    <Card
      className={cn(
        'group overflow-hidden flex flex-col transition-colors duration-150 hover:border-[#BDB7AA]',
        className
      )}
    >
      <div className="relative h-44 w-full overflow-hidden bg-[#EFECE4] border-b border-[#EFECE4]">
        {item.image_url ? (
          <img
            src={item.image_url}
            alt={item.title}
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 bg-[#EFECE4] text-[#8C887F]">
            <Tag className="h-9 w-9" weight="duotone" />
            <span className="text-[11px] font-medium">No photo attached</span>
          </div>
        )}

        <div className="absolute left-3 top-3 flex items-center gap-1.5">
          <Badge variant={item.item_type === 'lost' ? 'lost' : 'found'}>
            {item.item_type === 'lost' ? 'Lost' : 'Found'}
          </Badge>
          {item.status === 'matched' && (
            <Badge variant="warning">Matched</Badge>
          )}
          {item.status === 'recovered' && (
            <Badge variant="success">
              <CheckCircle className="h-3 w-3" weight="fill" />
              Recovered
            </Badge>
          )}
        </div>

        <div className="absolute right-3 top-3">
          <span className="inline-flex items-center rounded-md bg-white/95 border border-[#DFDBD2] px-2 py-0.5 text-[11px] font-semibold text-[#2E2C28]">
            {item.category}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-display line-clamp-1 text-base font-bold text-[#181816] group-hover:text-[#0D5C57] transition-colors">
          {item.title}
        </h3>
        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#57534E]">
          {safeDescription}
        </p>

        <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] text-[#52504B]">
          {item.color && (
            <span className="rounded bg-[#F6F4EF] border border-[#E6E2D8] px-2 py-0.5 font-medium">
              {item.color}
            </span>
          )}
          {item.brand && (
            <span className="rounded bg-[#F6F4EF] border border-[#E6E2D8] px-2 py-0.5 font-medium">
              {item.brand}
            </span>
          )}
          {item.distinguishing_features && (
            <span
              className="inline-flex items-center gap-1 rounded bg-[#E7F3F2] border border-[#B8DDD9] px-2 py-0.5 font-medium text-[#0D5C57]"
              title="Hidden ownership proof attached"
            >
              <ShieldCheck className="h-3 w-3" weight="bold" />
              Clues protected
            </span>
          )}
        </div>

        <div className="mt-auto pt-3.5 space-y-1.5 border-t border-[#EFECE4] text-xs text-[#57534E]">
          <div className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#0D5C57]" weight="bold" />
            <span className="truncate">{item.location}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 tabular-nums">
              <CalendarBlank className="h-3.5 w-3.5 shrink-0 text-[#78756E]" weight="bold" />
              {formatDate(item.item_date)}
            </span>
            {onViewDetails && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 px-2.5 text-[#0D5C57] hover:text-[#094541] hover:bg-[#E7F3F2]"
                onClick={() => onViewDetails(item)}
              >
                View Details
              </Button>
            )}
          </div>
        </div>

        {footerAction && <div className="mt-3 pt-3 border-t border-[#EFECE4]">{footerAction}</div>}
      </div>
    </Card>
  );
}
