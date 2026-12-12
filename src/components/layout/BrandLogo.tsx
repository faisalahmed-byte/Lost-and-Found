import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';

interface BrandLogoProps {
  to?: string;
  className?: string;
  compact?: boolean;
}

export function BrandLogo({ to = '/', className, compact = false }: BrandLogoProps) {
  return (
    <Link to={to} className={cn('inline-flex items-center gap-2.5 group', className)}>
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0D5C57] text-[#F6F4EF] transition-transform duration-150 ease-out group-hover:scale-[1.03]">
        <svg viewBox="0 0 32 32" className="h-6 w-6" fill="none" aria-hidden="true">
          <path
            d="M8 10.5C8 8.84315 9.34315 7.5 11 7.5H19L24.5 13V21.5C24.5 23.1569 23.1569 24.5 21.5 24.5H11C9.34315 24.5 8 23.1569 8 21.5V10.5Z"
            fill="#F6F4EF"
          />
          <path
            d="M18.5 7.5V12C18.5 12.8284 19.1716 13.5 20 13.5H24.5"
            stroke="#0D5C57"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <circle cx="15.5" cy="17.2" r="3.6" stroke="#0D5C57" strokeWidth="1.8" />
          <path d="M18.2 19.9L20.8 22.5" stroke="#C2410C" strokeWidth="2" strokeLinecap="round" />
          <circle cx="15.5" cy="17.2" r="1.15" fill="#C2410C" />
        </svg>
      </div>
      {!compact && (
        <div className="flex flex-col leading-none">
          <span className="font-display text-[17px] font-extrabold tracking-tight text-[#181816]">
            Lost <span className="text-[#0D5C57]">&amp; Found</span>
          </span>
          <span className="mt-0.5 text-[10px] font-medium tracking-wide text-[#78756E]">
            Property Recovery
          </span>
        </div>
      )}
    </Link>
  );
}
