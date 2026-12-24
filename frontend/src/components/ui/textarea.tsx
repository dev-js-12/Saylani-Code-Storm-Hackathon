import * as React from 'react';
import { cn } from '@/lib/utils';

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea
      ref={ref}
      className={cn(
        'min-h-28 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm outline-none transition focus:border-cyan focus:ring-2 focus:ring-cyan/20',
        className
      )}
      {...props}
    />
  )
);
Textarea.displayName = 'Textarea';
