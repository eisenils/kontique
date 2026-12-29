import { changePasswordSchema, updateMeSchema } from '@kontique/shared';
import type { FastifyPluginAsync } from 'fastify';
import { requireUserId, setSessionCookies } from '../cookies.js';
import { issueRefreshToken } from '../services/session.js';
import { changePassword, getMe, updateMe } from '../services/users.js';

export const meRoutes: FastifyPluginAsync = async (app) => {
  app.get('/me', async (request) => getMe(app.prisma, requireUserId(request)));

  app.patch('/me', async (request) => {
    const userId = requireUserId(request);
    return updateMe(app.prisma, userId, updateMeSchema.parse(request.body));
  });

  app.post(
    '/me/password',
    { config: { rateLimit: { max: 10, timeWindow: '15 minutes' } } },
    async (request, reply) => {
      const userId = requireUserId(request);
      const { currentPassword, newPassword } = changePasswordSchema.parse(request.body);
      await changePassword(app.prisma, userId, currentPassword, newPassword);
      // Every other device is signed out; this one gets a fresh session.
      const token = await issueRefreshToken(app.prisma, userId, request.headers['user-agent']);
      setSessionCookies(reply, app.config, userId, token);
      return reply.status(204).send();
    },
  );
};
