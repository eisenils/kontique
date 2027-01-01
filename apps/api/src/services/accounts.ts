import type { Account, CreateAccountInput, UpdateAccountInput } from '@kontique/shared';
import type { PrismaClient } from '../db.js';
import { HttpError } from '../errors.js';
import { uniqueName } from './db-errors.js';

export async function listAccounts(prisma: PrismaClient, userId: string): Promise<Account[]> {
  const [accounts, sums] = await Promise.all([
    prisma.account.findMany({
      where: { userId },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    }),
    prisma.transaction.groupBy({
      by: ['accountId'],
      where: { userId },
      _sum: { amountCents: true },
    }),
  ]);
  const sumById = new Map(sums.map((s) => [s.accountId, s._sum.amountCents ?? 0]));
  return accounts.map((a) => ({
    id: a.id,
    name: a.name,
    currency: a.currency,
    openingBalanceCents: a.openingBalanceCents,
    balanceCents: a.openingBalanceCents + (sumById.get(a.id) ?? 0),
    sortOrder: a.sortOrder,
    archivedAt: a.archivedAt?.toISOString() ?? null,
  }));
}

async function getAccount(prisma: PrismaClient, userId: string, id: string) {
  const account = (await listAccounts(prisma, userId)).find((a) => a.id === id);
  if (!account) throw new HttpError(404, 'not_found');
  return account;
}

export async function createAccount(
  prisma: PrismaClient,
  userId: string,
  input: CreateAccountInput,
) {
  const { id } = await uniqueName(prisma.account.create({ data: { ...input, userId } }));
  return getAccount(prisma, userId, id);
}

export async function updateAccount(
  prisma: PrismaClient,
  userId: string,
  id: string,
  { archived, ...fields }: UpdateAccountInput,
) {
  const current = await getAccount(prisma, userId, id);
  const archivedAt =
    archived === undefined
      ? undefined
      : archived
        ? new Date(current.archivedAt ?? Date.now())
        : null;
  await uniqueName(
    prisma.account.updateMany({ where: { id, userId }, data: { ...fields, archivedAt } }),
  );
  return getAccount(prisma, userId, id);
}

/** Deletes an unused account; one with transactions is archived so history survives. */
export async function removeAccount(prisma: PrismaClient, userId: string, id: string) {
  await getAccount(prisma, userId, id);
  const used = await prisma.transaction.count({ where: { userId, accountId: id } });
  if (used > 0) {
    await updateAccount(prisma, userId, id, { archived: true });
    return { result: 'archived' as const };
  }
  await prisma.account.deleteMany({ where: { id, userId } });
  return { result: 'deleted' as const };
}
