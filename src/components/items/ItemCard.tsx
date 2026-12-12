import { Calendar, CheckCircle2, MapPin, ShieldCheck, Tag } from 'lucide-react';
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
        'group overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-soft',
        className
      )}
    >
      <div className="relative h-44 w-full overflow-hidden bg-slate-100">
        {item.image_url ? (
          <img
            src={item.image_url}
            alt={item.title}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-indigo-50 to-blue-50 text-indigo-300">
            <Tag className="h-12 w-12" />
          </div>
        )}

        <div className="absolute left-3 top-3 flex items-center gap-1.5">
          <Badge variant={item.item_type === 'lost' ? 'lost' : 'found'} className="shadow-sm">
            {item.item_type === 'lost' ? 'Lost' : 'Found'}
          </Badge>
          {item.status === 'recovered' && (
            <Badge variant="success" className="shadow-sm">
              <CheckCircle2 className="h-3 w-3" />
              Recovered
            </Badge>
          )}
        </div>

        <div className="absolute right-3 top-3">
          <span className="inline-flex items-center rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 backdrop-blur-sm shadow-sm">
            {item.category}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="line-clamp-1 text-base font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">
          {item.title}
        </h3>
        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-500">
          {safeDescription}
        </p>

        <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] text-slate-600">
          {item.color && (
            <span className="rounded-md bg-slate-100 px-2 py-0.5 font-medium">{item.color}</span>
          )}
          {item.brand && (
            <span className="rounded-md bg-slate-100 px-2 py-0.5 font-medium">{item.brand}</span>
          )}
          {item.distinguishing_features && (
            <span
              className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-0.5 font-medium text-indigo-700"
              title="Hidden ownership proof attached"
            >
              <ShieldCheck className="h-3 w-3" />
              Verified clues protected
            </span>
          )}
        </div>

        <div className="mt-auto pt-4 space-y-1.5 border-t border-slate-100 text-xs text-slate-500">
          <div className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
            <span className="truncate">{item.location}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              {formatDate(item.item_date)}
            </span>
            {onViewDetails && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 px-2.5 text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50"
                onClick={() => onViewDetails(item)}
              >
                View Details
              </Button>
            )}
          </div>
        </div>

        {footerAction && <div className="mt-3 pt-3 border-t border-slate-100">{footerAction}</div>}
      </div>
    </Card>
  );
}
