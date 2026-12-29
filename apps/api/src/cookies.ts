import type { FastifyReply, FastifyRequest } from 'fastify';
import type { Config } from './config.js';
import { HttpError } from './errors.js';
import { ACCESS_TTL_SECONDS, REFRESH_TTL_SECONDS } from './services/session.js';

export const ACCESS_COOKIE = 'kq_access';
export const REFRESH_COOKIE = 'kq_refresh';

const options = (config: Config) => ({
  path: '/',
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: config.APP_URL.startsWith('https://'),
});

export function setSessionCookies(
  reply: FastifyReply,
  config: Config,
  userId: string,
  refreshToken: string,
) {
  // The access token is "userId.expiry", HMAC-signed with AUTH_SECRET by @fastify/cookie.
  const expires = Math.floor(Date.now() / 1000) + ACCESS_TTL_SECONDS;
  reply.setCookie(ACCESS_COOKIE, `${userId}.${expires}`, {
    ...options(config),
    signed: true,
    maxAge: ACCESS_TTL_SECONDS,
  });
  reply.setCookie(REFRESH_COOKIE, refreshToken, {
    ...options(config),
    maxAge: REFRESH_TTL_SECONDS,
  });
}

export function clearSessionCookies(reply: FastifyReply, config: Config) {
  reply.clearCookie(ACCESS_COOKIE, options(config));
  reply.clearCookie(REFRESH_COOKIE, options(config));
}

/** Returns the signed-in user's id or throws 401. */
export function requireUserId(request: FastifyRequest): string {
  const raw = request.cookies[ACCESS_COOKIE];
  const cookie = raw ? request.unsignCookie(raw) : undefined;
  const [userId, expires] = cookie?.valid ? (cookie.value?.split('.') ?? []) : [];
  if (!userId || Number(expires) <= Date.now() / 1000) throw new HttpError(401, 'unauthorized');
  return userId;
}
