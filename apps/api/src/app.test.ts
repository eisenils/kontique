import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildApp } from './app.js';
import { loadConfig } from './config.js';
import type { PrismaClient } from './db.js';

const config = loadConfig({
  NODE_ENV: 'test',
  DATABASE_URL: 'postgresql://x:x@localhost:5432/x',
  AUTH_SECRET: 'a'.repeat(32),
  WEB_DIST: '/definitely/not/here', // API only
});

function fakePrisma(queryRaw: () => Promise<unknown>) {
  return { $queryRaw: vi.fn(queryRaw), $disconnect: vi.fn() } as unknown as PrismaClient;
}

describe('api', () => {
  const apps: Awaited<ReturnType<typeof buildApp>>[] = [];
  afterEach(async () => {
    await Promise.all(apps.splice(0).map((a) => a.close()));
  });
  async function make(queryRaw: () => Promise<unknown> = async () => [{ ok: 1 }]) {
    const app = await buildApp({ config, prisma: fakePrisma(queryRaw) });
    apps.push(app);
    return app;
  }

  it('GET /api/health → 200 when the database answers', async () => {
    const app = await make();
    const res = await app.inject({ method: 'GET', url: '/api/health' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ status: 'ok', db: 'up' });
  });

  it('GET /api/health → 503 when the database is down', async () => {
    const app = await make(async () => {
      throw new Error('connection refused');
    });
    const res = await app.inject({ method: 'GET', url: '/api/health' });
    expect(res.statusCode).toBe(503);
    expect(res.json()).toMatchObject({ status: 'degraded', db: 'down' });
  });

  it('unknown API routes return JSON 404', async () => {
    const app = await make();
    const res = await app.inject({ method: 'GET', url: '/api/nope' });
    expect(res.statusCode).toBe(404);
    expect(res.json()).toEqual({ error: 'not_found' });
  });

  it('sets security headers', async () => {
    const app = await make();
    const res = await app.inject({ method: 'GET', url: '/api/health' });
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['content-security-policy']).toBeDefined();
  });
});

describe('config', () => {
  it('rejects a short AUTH_SECRET', () => {
    expect(() =>
      loadConfig({ DATABASE_URL: 'postgresql://x', AUTH_SECRET: 'short' } as NodeJS.ProcessEnv),
    ).toThrow(/AUTH_SECRET/);
  });
});
