import type { PrismaClient } from '../db.js';

/** In-memory stand-in for the few Prisma calls auth uses (real PostgreSQL tests start in step 3). */
type Row = Record<string, unknown>;

function matches(row: Row, where: Row) {
  return Object.entries(where).every(([key, expected]) => {
    if (expected && typeof expected === 'object' && 'lte' in expected) {
      return (row[key] as Date) <= (expected.lte as Date);
    }
    return row[key] === expected;
  });
}

function table(rows: Row[], defaults: () => Row) {
  const find = (where: Row) => rows.find((row) => matches(row, where));
  return {
    findUnique: async ({ where }: { where: Row }) => find(where) ?? null,
    findMany: async () => rows,
    count: async () => rows.length,
    create: async ({ data }: { data: Row }) => {
      const row = { id: `id${rows.length + 1}`, ...defaults(), ...data };
      rows.push(row);
      return row;
    },
    update: async ({ where, data }: { where: Row; data: Row }) => Object.assign(find(where)!, data),
    updateMany: async ({ where, data }: { where: Row; data: Row }) => {
      const hit = rows.filter((row) => matches(row, where));
      hit.forEach((row) => Object.assign(row, data));
      return { count: hit.length };
    },
    deleteMany: async ({ where }: { where: Row }) => {
      const before = rows.length;
      for (let i = rows.length - 1; i >= 0; i--) {
        if (matches(rows[i]!, where)) rows.splice(i, 1);
      }
      return { count: before - rows.length };
    },
  };
}

export function createFakePrisma() {
  const users: Row[] = [];
  const tokens: Row[] = [];
  const prisma = {
    user: table(users, () => ({
      language: 'en',
      theme: 'system',
      font: 'brand',
      timezone: 'Europe/Berlin',
      onboardedAt: null,
      createdAt: new Date(),
    })),
    refreshToken: table(tokens, () => ({ revokedAt: null })),
    $disconnect: async () => {},
  } as unknown as PrismaClient;
  return { prisma, users, tokens };
}
