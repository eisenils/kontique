import { categoryLabel, formatCents, type Language } from '@kontique/shared';
import type { TransactionRowData } from '../features/transactions/TransactionRow';

/** Fake data used ONLY by the design system page and its screen previews. */
export function sampleDays(language: Language, t: (key: string) => string) {
  const row = (
    id: string,
    type: TransactionRowData['type'],
    amountCents: number,
    counterparty: string,
    categoryKey: string,
    accountName: string,
    time: string,
    tags?: TransactionRowData['tags'],
  ): TransactionRowData => ({
    id,
    type,
    amountCents,
    counterparty,
    categoryLabel: categoryLabel(categoryKey, language),
    accountName,
    time,
    ...(tags ? { tags } : {}),
  });

  const days = [
    {
      label: t('common.today'),
      rows: [
        row('1', 'EXPENSE', -2349, 'REWE', 'food_and_drinks.groceries', 'Checking', '18:42', [
          { id: 't1', title: 'Weekly', color: '#0f766e' },
        ]),
        row('2', 'EXPENSE', -4990, 'Deutsche Bahn', 'mobility.train', 'Checking', '08:15'),
      ],
    },
    {
      label: t('common.yesterday'),
      rows: [
        row('3', 'INCOME', 285000, 'Acme GmbH', 'income.salary', 'Checking', '09:00'),
        row('4', 'EXPENSE', -1299, 'Netflix', 'leisure.streaming', 'Checking', '07:30', [
          { id: 't2', title: 'Subscription', color: '#7c3aed' },
          { id: 't3', title: 'Shared', color: '#d97706' },
        ]),
        row('5', 'TRANSFER', -50000, 'Savings', 'transfer.internal', 'Checking', '07:00'),
      ],
    },
  ];

  return days.map((day) => ({
    ...day,
    totalLabel: formatCents(
      day.rows.filter((r) => r.type !== 'TRANSFER').reduce((sum, r) => sum + r.amountCents, 0),
      { language, signDisplay: 'always' },
    ),
  }));
}
