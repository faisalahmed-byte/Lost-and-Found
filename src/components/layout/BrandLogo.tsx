import { Link } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

interface BrandLogoProps {
  to?: string;
  className?: string;
  compact?: boolean;
}

export function BrandLogo({ to = '/', className, compact = false }: BrandLogoProps) {
  return (
    <Link to={to} className={cn('inline-flex items-center gap-2.5 group', className)}>
      <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm transition-transform group-hover:scale-105">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2">
          <circle cx="10.5" cy="10.5" r="6" />
          <path d="M15 15l5 5" strokeLinecap="round" />
        </svg>
        <Sparkles className="absolute -right-1 -top-1 h-3.5 w-3.5 rounded-full bg-white p-0.5 text-indigo-600 shadow-sm" />
      </div>
      {!compact && (
        <div className="flex flex-col leading-none">
          <span className="text-base font-extrabold tracking-tight text-slate-900">
            Lost<span className="text-indigo-600">AndFound</span>
          </span>
          <span className="text-[10px] font-medium tracking-wide text-slate-400">
            AI Recovery Engine
          </span>
        </div>
      )}
    </Link>
  );
}
