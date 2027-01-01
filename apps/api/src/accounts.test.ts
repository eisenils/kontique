// Runs against a real PostgreSQL in a throwaway schema. Skipped without TEST_DATABASE_URL.
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildApp } from './app.js';
import { loadConfig } from './config.js';
import { PrismaClient } from './generated/prisma/client.js';
import { createUser } from './services/user-admin.js';

const url = process.env.TEST_DATABASE_URL;
const ORIGIN = 'http://localhost:5173';

describe.skipIf(!url)('accounts, tags, categories', () => {
  const schema = `test_${randomBytes(6).toString('hex')}`;
  let prisma: PrismaClient;
  let app: Awaited<ReturnType<typeof buildApp>>;
  let a: Record<string, string>;
  let b: Record<string, string>;
  let aId: string;

  async function signIn(email: string) {
    const { password } = await createUser(prisma, email, 'Test');
    const res = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      headers: { origin: ORIGIN },
      payload: { email, password },
    });
    return Object.fromEntries(res.cookies.map((c) => [c.name, c.value]));
  }

  const send = (
    method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
    path: string,
    cookies: Record<string, string>,
    payload?: object,
  ) =>
    app.inject({
      method,
      url: `/api${path}`,
      cookies,
      ...(method === 'GET' ? {} : { headers: { origin: ORIGIN }, payload: payload ?? {} }),
    });

  beforeAll(async () => {
    const target = new URL(url!);
    target.searchParams.set('schema', schema);
    execFileSync('pnpm', ['exec', 'prisma', 'migrate', 'deploy'], {
      env: { ...process.env, DATABASE_URL: target.toString() },
    });
    prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url! }, { schema }) });
    const config = loadConfig({
      NODE_ENV: 'test',
      DATABASE_URL: url!,
      AUTH_SECRET: 'a'.repeat(32),
      APP_URL: ORIGIN,
      WEB_DIST: '/definitely/not/here',
    });
    app = await buildApp({ config, prisma });
    a = await signIn('a@example.com');
    b = await signIn('b@example.com');
    aId = (await prisma.user.findUniqueOrThrow({ where: { email: 'a@example.com' } })).id;
  }, 60_000);

  afterAll(async () => {
    await app?.close();
    await prisma?.$executeRawUnsafe(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
    await prisma?.$disconnect();
  });

  it('derives the balance and archives a used account instead of deleting it', async () => {
    const created = await send('POST', '/accounts', a, {
      name: 'Checking',
      openingBalanceCents: 10_000,
    });
    expect(created.statusCode).toBe(201);
    const { id } = created.json();
    await prisma.transaction.create({
      data: {
        userId: aId,
        accountId: id,
        type: 'EXPENSE',
        amountCents: -2_349,
        occurredAt: new Date(),
      },
    });
    expect((await send('GET', '/accounts', a)).json()[0].balanceCents).toBe(7_651);
    expect((await send('DELETE', `/accounts/${id}`, a)).json()).toEqual({ result: 'archived' });
    expect((await send('GET', '/accounts', a)).json()[0].archivedAt).not.toBeNull();
  });

  it('deletes an unused account and refuses duplicate names', async () => {
    const first = await send('POST', '/accounts', a, { name: 'Cash' });
    expect((await send('POST', '/accounts', a, { name: 'Cash' })).statusCode).toBe(409);
    const res = await send('DELETE', `/accounts/${first.json().id}`, a);
    expect(res.json()).toEqual({ result: 'deleted' });
  });

  it.each([
    ['/accounts', { name: 'Private' }, { name: 'Stolen' }],
    ['/tags', { title: 'Private' }, { title: 'Stolen' }],
  ])('keeps %s of user A away from user B', async (path, create, change) => {
    const { id } = (await send('POST', path, a, create)).json();
    expect((await send('GET', path, b)).json()).toEqual([]);
    expect((await send('PATCH', `${path}/${id}`, b, change)).statusCode).toBe(404);
    expect((await send('DELETE', `${path}/${id}`, b)).statusCode).toBe(404);
    expect((await send('GET', path, a)).body).toContain('Private');
    expect((await send('GET', path, a)).body).not.toContain('Stolen');
  });

  it('rejects bad input and signed-out requests', async () => {
    expect((await send('POST', '/accounts', a, { name: 'X', userId: 'y' })).statusCode).toBe(400);
    expect((await send('POST', '/tags', a, { title: 'X', color: 'red' })).statusCode).toBe(400);
    expect((await send('GET', '/categories', {})).statusCode).toBe(401);
  });

  it('returns categories as a tree', async () => {
    const parent = await prisma.category.create({ data: { key: 'p', type: 'EXPENSE' } });
    await prisma.category.create({ data: { key: 'p.c', type: 'EXPENSE', parentId: parent.id } });
    const tree = (await send('GET', '/categories', a)).json();
    expect(tree).toHaveLength(1);
    expect(tree[0].children[0].key).toBe('p.c');
  });
});
