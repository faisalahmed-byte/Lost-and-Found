import * as React from 'react';
import { cn } from '@/lib/utils';

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type, ...props }, ref) => (
    <input
      type={type}
      className={cn(
        'flex h-10 w-full rounded-lg border border-[#D5D0C5] bg-white px-3 py-2 text-sm text-[#181816] placeholder:text-[#8C887F] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D5C57]/25 focus-visible:border-[#0D5C57] disabled:cursor-not-allowed disabled:opacity-50',
        className
      )}
      ref={ref}
      {...props}
    />
  )
);
Input.displayName = 'Input';

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    className={cn(
      'flex min-h-[96px] w-full rounded-lg border border-[#D5D0C5] bg-white px-3 py-2 text-sm text-[#181816] placeholder:text-[#8C887F] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D5C57]/25 focus-visible:border-[#0D5C57] disabled:cursor-not-allowed disabled:opacity-50',
      className
    )}
    ref={ref}
    {...props}
  />
));
Textarea.displayName = 'Textarea';

export const Label = React.forwardRef<
  HTMLLabelElement,
  React.LabelHTMLAttributes<HTMLLabelElement>
>(({ className, ...props }, ref) => (
  <label
    ref={ref}
    className={cn('text-sm font-medium text-[#2E2C28] leading-none', className)}
    {...props}
  />
));
Label.displayName = 'Label';
