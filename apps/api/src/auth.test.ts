import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { buildApp } from './app.js';
import { loadConfig } from './config.js';
import { createUser, resetPassword } from './services/user-admin.js';
import { createFakePrisma } from './test/fake-prisma.js';

const ORIGIN = 'http://localhost:5173';
const config = loadConfig({
  NODE_ENV: 'test',
  DATABASE_URL: 'postgresql://x:x@localhost:5432/x',
  AUTH_SECRET: 'a'.repeat(32),
  APP_URL: ORIGIN,
  WEB_DIST: '/definitely/not/here',
});

type Cookies = Record<string, string>;
let fake: ReturnType<typeof createFakePrisma>;
let app: Awaited<ReturnType<typeof buildApp>>;
let password: string;

beforeEach(async () => {
  fake = createFakePrisma();
  app = await buildApp({ config, prisma: fake.prisma });
  password = (await createUser(fake.prisma, ' Me@Example.com ', 'Me')).password;
});
afterEach(() => app.close());

function send(
  url: string,
  payload: object = {},
  cookies: Cookies = {},
  method: 'POST' | 'PATCH' = 'POST',
) {
  return app.inject({ method, url, payload, cookies, headers: { origin: ORIGIN } });
}
const jar = (res: { cookies: { name: string; value: string }[] }): Cookies =>
  Object.fromEntries(res.cookies.map((c) => [c.name, c.value]));
const login = (pw = password, email = 'me@example.com') =>
  send('/api/auth/login', { email, password: pw });
const me = (cookies: Cookies) => app.inject({ method: 'GET', url: '/api/me', cookies });

describe('login', () => {
  it('sets HttpOnly cookies and returns the user without the hash', async () => {
    const res = await login();
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ email: 'me@example.com', role: 'OWNER', onboardedAt: null });
    expect(res.body).not.toContain('passwordHash');
    for (const cookie of res.cookies) {
      expect(cookie).toMatchObject({ httpOnly: true, sameSite: 'Lax', path: '/' });
    }
    expect((await me(jar(res))).statusCode).toBe(200);
  });

  it('answers wrong password and unknown email identically', async () => {
    const wrong = await login('nope');
    const unknown = await login('nope', 'who@example.com');
    expect(wrong.statusCode).toBe(401);
    expect(unknown.statusCode).toBe(401);
    expect(unknown.body).toBe(wrong.body);
  });

  it('is rate limited per email', async () => {
    for (let i = 0; i < 10; i++) await login('nope');
    const blocked = await login('nope');
    expect(blocked.statusCode).toBe(429);
    expect(blocked.json()).toEqual({ error: 'rate_limited' });
  });

  it('uses Secure cookies behind https', async () => {
    const url = 'https://kontique.example.com';
    const secure = await buildApp({ config: { ...config, APP_URL: url }, prisma: fake.prisma });
    const res = await secure.inject({
      method: 'POST',
      url: '/api/auth/login',
      headers: { origin: url },
      payload: { email: 'me@example.com', password },
    });
    expect(res.cookies.every((c) => c.secure)).toBe(true);
    await secure.close();
  });

  it('cannot dodge the rate limit with a faked X-Forwarded-For', async () => {
    const attempt = (i: number) =>
      app.inject({
        method: 'POST',
        url: '/api/auth/login',
        headers: { origin: ORIGIN, 'x-forwarded-for': `198.51.100.${i}, 203.0.113.7` },
        payload: { email: 'me@example.com', password: 'nope' },
      });
    for (let i = 0; i < 10; i++) await attempt(i);
    expect((await attempt(10)).statusCode).toBe(429);
  });
});

describe('CSRF checks', () => {
  it.each([undefined, 'https://evil.example'])('rejects origin %s', async (origin) => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/auth/logout',
      headers: origin ? { origin } : {},
      payload: {},
    });
    expect(res.statusCode).toBe(403);
  });

  it('rejects non-JSON requests', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      headers: { origin: ORIGIN, 'content-type': 'text/plain' },
      payload: 'x',
    });
    expect(res.statusCode).toBe(415);
  });
});

describe('sessions', () => {
  it('rejects missing and forged access cookies', async () => {
    expect((await me({})).statusCode).toBe(401);
    expect((await me({ kq_access: `${fake.users[0]?.id}.9999999999` })).statusCode).toBe(401);
  });

  it('rotates, and a reused token logs the whole family out', async () => {
    const first = jar(await login());
    const otherDevice = jar(await login());
    const rotated = await send('/api/auth/refresh', {}, first);
    expect(rotated.statusCode).toBe(204);
    const second = jar(rotated);
    expect(second.kq_refresh).not.toBe(first.kq_refresh);

    expect((await send('/api/auth/refresh', {}, first)).statusCode).toBe(401);
    expect((await send('/api/auth/refresh', {}, second)).statusCode).toBe(401);
    expect((await send('/api/auth/refresh', {}, otherDevice)).statusCode).toBe(204);
  });

  it('rejects an expired refresh token', async () => {
    const cookies = jar(await login());
    fake.tokens.forEach((t) => (t.expiresAt = new Date(0)));
    expect((await send('/api/auth/refresh', {}, cookies)).statusCode).toBe(401);
  });

  it('logout revokes the refresh token', async () => {
    const cookies = jar(await login());
    expect((await send('/api/auth/logout', {}, cookies)).statusCode).toBe(204);
    expect((await send('/api/auth/refresh', {}, cookies)).statusCode).toBe(401);
  });
});

describe('me', () => {
  it('updates preferences and keeps the first onboarding date', async () => {
    const cookies = jar(await login());
    const patch = { language: 'de', font: 'system', onboarded: true };
    const res = await send('/api/me', patch, cookies, 'PATCH');
    expect(res.json()).toMatchObject({ language: 'de', font: 'system' });
    const date = res.json().onboardedAt;
    expect(date).toEqual(expect.any(String));
    const again = await send('/api/me', { onboarded: true }, cookies, 'PATCH');
    expect(again.json().onboardedAt).toBe(date);
  });

  it.each([{ role: 'OWNER' }, { timezone: 'Mars/Base' }, { theme: 'pink' }])(
    'rejects %j',
    async (patch) => {
      const cookies = jar(await login());
      expect((await send('/api/me', patch, cookies, 'PATCH')).statusCode).toBe(400);
    },
  );

  it('changes the password and signs out other devices', async () => {
    const here = jar(await login());
    const there = jar(await login());
    const newPassword = 'a-much-longer-password';
    const bad = await send('/api/me/password', { currentPassword: 'no', newPassword }, here);
    expect(bad.statusCode).toBe(400);

    const res = await send('/api/me/password', { currentPassword: password, newPassword }, here);
    expect(res.statusCode).toBe(204);
    expect((await send('/api/auth/refresh', {}, there)).statusCode).toBe(401);
    expect((await send('/api/auth/refresh', {}, jar(res))).statusCode).toBe(204);
    expect((await login(newPassword)).statusCode).toBe(200);
  });
});

describe('user admin', () => {
  it('makes only the first user OWNER and refuses duplicates', async () => {
    expect((await createUser(fake.prisma, 'two@example.com', 'Two')).role).toBe('MEMBER');
    await expect(createUser(fake.prisma, 'ME@example.com', 'Me')).rejects.toThrow('already exists');
  });

  it('reset-password ends all sessions', async () => {
    const cookies = jar(await login());
    const reset = await resetPassword(fake.prisma, 'me@example.com');
    expect((await send('/api/auth/refresh', {}, cookies)).statusCode).toBe(401);
    expect((await login(reset.password)).statusCode).toBe(200);
  });
});
