import type { Language, TransactionType } from '@kontique/shared';
import { formatCents } from '@kontique/shared';
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight } from 'lucide-react';
import { TagChip } from '../../components/ui/Badge';
import { cn } from '../../lib/cn';

export interface TransactionRowData {
  id: string;
  type: TransactionType;
  amountCents: number;
  counterparty: string;
  categoryLabel: string;
  accountName: string;
  time: string;
  tags?: { id: string; title: string; color: string }[];
}

const ICONS = { INCOME: ArrowDownLeft, EXPENSE: ArrowUpRight, TRANSFER: ArrowLeftRight } as const;

/**
 * One transaction. Same layout from 320px up: icon tile · two text lines · amount.
 * Income is green; expenses stay in the normal text colour (calm, not alarming); transfers are muted.
 */
export function TransactionRow({
  data,
  language,
  onClick,
}: {
  data: TransactionRowData;
  language: Language;
  onClick?: () => void;
}) {
  const Icon = ICONS[data.type];
  const Wrapper = onClick ? 'button' : 'div';

  return (
    <Wrapper
      {...(onClick ? { type: 'button' as const, onClick } : {})}
      className={cn(
        'flex w-full items-center gap-3 px-1 py-3 text-left sm:gap-4 sm:px-2',
        onClick && 'rounded-control transition-colors hover:bg-surface-2',
      )}
    >
      <span
        className={cn(
          'grid size-11 shrink-0 place-items-center rounded-2xl',
          data.type === 'INCOME' ? 'bg-positive/12 text-positive' : 'bg-surface-2 text-muted',
        )}
        aria-hidden
      >
        <Icon className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">{data.counterparty}</span>
        <span className="block truncate text-sm text-muted">
          {data.categoryLabel} · {data.accountName}
        </span>
        {data.tags?.length ? (
          <span className="mt-1.5 flex flex-wrap gap-1.5">
            {data.tags.map((tag) => (
              <TagChip key={tag.id} title={tag.title} color={tag.color} />
            ))}
          </span>
        ) : null}
      </span>
      <span className="shrink-0 text-right">
        <span
          className={cn(
            'money block font-extrabold',
            data.type === 'INCOME' && 'text-positive',
            data.type === 'TRANSFER' && 'text-muted',
          )}
        >
          {formatCents(data.amountCents, {
            language,
            signDisplay: data.type === 'INCOME' ? 'always' : 'auto',
          })}
        </span>
        <span className="block text-xs text-muted">{data.time}</span>
      </span>
    </Wrapper>
  );
}

export function DayHeader({ label, totalLabel }: { label: string; totalLabel: string }) {
  return (
    <div className="flex items-baseline justify-between px-1 pt-5 pb-1 text-sm sm:px-2">
      <h3 className="font-bold">{label}</h3>
      <span className="money text-muted">{totalLabel}</span>
    </div>
  );
}
