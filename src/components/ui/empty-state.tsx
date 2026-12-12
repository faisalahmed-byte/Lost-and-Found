import React from 'react';
import { cn } from '@/lib/utils';

interface EmptyStateProps {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({ icon: Icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-xl border border-dashed border-[#D5D0C5] bg-white px-6 py-12 text-center',
        className
      )}
    >
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#E7F3F2] text-[#0D5C57]">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="font-display text-base font-bold text-[#181816]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-[#57534E]">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
