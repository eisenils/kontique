import { loginSchema } from '@kontique/shared';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { clearSessionCookies, REFRESH_COOKIE, setSessionCookies } from '../cookies.js';
import { HttpError } from '../errors.js';
import { verifyPassword } from '../services/password.js';
import {
  deleteExpiredTokens,
  endSession,
  issueRefreshToken,
  rotateRefreshToken,
} from '../services/session.js';
import { getMe } from '../services/users.js';

const emptyBody = z.strictObject({});
const TEN_ATTEMPTS = { max: 10, timeWindow: '15 minutes' };

export const authRoutes: FastifyPluginAsync = async (app) => {
  app.post(
    '/login',
    {
      config: {
        rateLimit: {
          ...TEN_ATTEMPTS,
          hook: 'preHandler', // the body is needed for the key
          keyGenerator: (request) => {
            const body = loginSchema.safeParse(request.body);
            return `${request.ip}|${body.success ? body.data.email : ''}`;
          },
        },
      },
    },
    async (request, reply) => {
      const { email, password } = loginSchema.parse(request.body);
      const user = await app.prisma.user.findUnique({ where: { email } });
      const valid = await verifyPassword(user?.passwordHash, password);
      if (!user || !valid) throw new HttpError(401, 'invalid_credentials');

      await deleteExpiredTokens(app.prisma, user.id);
      const token = await issueRefreshToken(app.prisma, user.id, request.headers['user-agent']);
      setSessionCookies(reply, app.config, user.id, token);
      return getMe(app.prisma, user.id);
    },
  );

  // No email in this request, so the limit is per IP. A healthy client refreshes every 15 minutes.
  app.post(
    '/refresh',
    { config: { rateLimit: { max: 30, timeWindow: '15 minutes' } } },
    async (request, reply) => {
      emptyBody.parse(request.body);
      const current = request.cookies[REFRESH_COOKIE];
      if (!current) throw new HttpError(401, 'unauthorized');
      // Cookies are deliberately not cleared on failure: a parallel tab may just have set new ones.
      const { userId, token } = await rotateRefreshToken(
        app.prisma,
        current,
        request.headers['user-agent'],
      );
      setSessionCookies(reply, app.config, userId, token);
      return reply.status(204).send();
    },
  );

  app.post('/logout', async (request, reply) => {
    emptyBody.parse(request.body);
    const current = request.cookies[REFRESH_COOKIE];
    if (current) await endSession(app.prisma, current);
    clearSessionCookies(reply, app.config);
    return reply.status(204).send();
  });
};
