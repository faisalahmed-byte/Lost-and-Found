import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold transition-colors',
  {
    variants: {
      variant: {
        default: 'bg-[#E7F3F2] text-[#0D5C57] border border-[#B8DDD9]',
        secondary: 'bg-[#EFECE4] text-[#52504B] border border-[#DFDBD2]',
        lost: 'bg-[#FEF1EC] text-[#B93815] border border-[#F8CFC0]',
        found: 'bg-[#ECF6FD] text-[#0369A1] border border-[#BAE0F8]',
        success: 'bg-[#ECFDF3] text-[#15803D] border border-[#BBE7CA]',
        warning: 'bg-[#FEF7E6] text-[#B45309] border border-[#F6DBA2]',
        destructive: 'bg-[#FEE2E2] text-[#991B1B] border border-[#FECACA]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
