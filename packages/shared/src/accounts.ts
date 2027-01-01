import { z } from 'zod';
import { DEFAULT_CURRENCY } from './constants.js';

// PostgreSQL Int range: larger values must be a 400, not a database error.
const cents = z.int().min(-2_147_483_648).max(2_147_483_647);
const accountName = z.string().trim().min(1).max(60);

export const idParamsSchema = z.strictObject({ id: z.string().min(1).max(40) });

export const createAccountSchema = z.strictObject({
  name: accountName,
  currency: z.string().regex(/^[A-Z]{3}$/).default(DEFAULT_CURRENCY),
  openingBalanceCents: cents.default(0),
});

// No currency: changing it would silently reinterpret existing amounts.
export const updateAccountSchema = z.strictObject({
  name: accountName.optional(),
  openingBalanceCents: cents.optional(),
  sortOrder: z.int().min(0).max(10_000).optional(),
  archived: z.boolean().optional(),
});

const tagTitle = z.string().trim().min(1).max(40);
const tagColor = z.string().regex(/^#[0-9a-fA-F]{6}$/);

export const createTagSchema = z.strictObject({ title: tagTitle, color: tagColor.optional() });
export const updateTagSchema = z.strictObject({
  title: tagTitle.optional(),
  color: tagColor.optional(),
});

export type CreateAccountInput = z.infer<typeof createAccountSchema>;
export type UpdateAccountInput = z.infer<typeof updateAccountSchema>;
export type CreateTagInput = z.infer<typeof createTagSchema>;
export type UpdateTagInput = z.infer<typeof updateTagSchema>;

export interface Account {
  id: string;
  name: string;
  currency: string;
  openingBalanceCents: number;
  balanceCents: number;
  sortOrder: number;
  archivedAt: string | null;
}

export interface Tag {
  id: string;
  title: string;
  color: string;
}

export interface CategoryNode {
  id: string;
  key: string;
  type: 'EXPENSE' | 'INCOME' | 'TRANSFER';
  children: CategoryNode[];
}
