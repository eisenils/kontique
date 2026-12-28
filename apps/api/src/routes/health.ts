import type { FastifyPluginAsync } from 'fastify';

export const healthRoutes: FastifyPluginAsync = async (app) => {
  app.get('/health', { config: { rateLimit: false } }, async (_request, reply) => {
    try {
      await app.prisma.$queryRaw`SELECT 1`;
      return { status: 'ok', db: 'up', time: new Date().toISOString() };
    } catch (error) {
      app.log.error(error, 'health check: database unreachable');
      return reply
        .status(503)
        .send({ status: 'degraded', db: 'down', time: new Date().toISOString() });
    }
  });
};
