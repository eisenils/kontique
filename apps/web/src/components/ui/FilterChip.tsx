import type { ButtonHTMLAttributes } from 'react';
import { cn } from '../../lib/cn';

export function FilterChip({
  active,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={cn(
        'inline-flex h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors',
        active
          ? 'border-primary bg-primary-soft text-primary'
          : 'border-border bg-surface text-text hover:bg-surface-2',
        className,
      )}
      {...props}
    />
  );
}
