import { forwardRef, type InputHTMLAttributes } from 'react';
import { cn } from '../../lib/cn';

/** 16px text on purpose: smaller input text makes iOS Safari zoom the page on focus. */
export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className, ...props }, ref) {
    return (
      <input
        ref={ref}
        className={cn(
          'h-12 w-full rounded-control border border-border bg-surface px-4 text-base text-text',
          'placeholder:text-muted/70 transition-colors hover:border-muted/50',
          'focus-visible:border-primary focus-visible:outline-2 focus-visible:-outline-offset-1',
          'aria-[invalid=true]:border-negative aria-[invalid=true]:outline-negative',
          'disabled:cursor-not-allowed disabled:bg-surface-2 disabled:text-muted',
          className,
        )}
        {...props}
      />
    );
  },
);
