import { cn } from '../../lib/cn';

/** The Kontique mark: a soft wallet shape on the brand colour. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-on-primary',
        className,
      )}
      aria-hidden
    >
      <svg viewBox="0 0 64 64" className="size-[62%]" fill="currentColor">
        <path d="M10 18a8 8 0 0 1 8-8h26a6 6 0 0 1 6 6v6H20a3 3 0 0 0 0 6h30a4 4 0 0 1 4 4v18a8 8 0 0 1-8 8H18a8 8 0 0 1-8-8V18Z" />
        <circle cx="42" cy="42" r="3.4" fill="var(--primary)" />
      </svg>
    </span>
  );
}

export function Logo({ className, tagline }: { className?: string; tagline?: string }) {
  return (
    <div className={cn('flex items-center gap-3', className)}>
      <BrandMark />
      <div>
        <div className="text-lg leading-tight font-extrabold tracking-tight">Kontique</div>
        {tagline ? <div className="text-xs text-muted">{tagline}</div> : null}
      </div>
    </div>
  );
}
