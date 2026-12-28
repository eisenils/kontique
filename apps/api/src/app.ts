import { existsSync } from 'node:fs';
import path from 'node:path';
import cookie from '@fastify/cookie';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import fastifyStatic from '@fastify/static';
import Fastify, { type FastifyError } from 'fastify';
import { ZodError } from 'zod';
import type { Config } from './config.js';
import type { PrismaClient } from './db.js';
import { healthRoutes } from './routes/health.js';

declare module 'fastify' {
  interface FastifyInstance {
    prisma: PrismaClient;
    config: Config;
  }
}

export interface AppDeps {
  config: Config;
  prisma: PrismaClient;
}

export async function buildApp({ config, prisma }: AppDeps) {
  const app = Fastify({
    logger: config.NODE_ENV === 'test' ? false : { level: config.LOG_LEVEL },
    // Traefik (and Cloudflare in front of it) set X-Forwarded-For; needed for correct client IPs.
    trustProxy: true,
    bodyLimit: 5 * 1024 * 1024, // CSV imports
  });

  app.decorate('prisma', prisma);
  app.decorate('config', config);

  await app.register(helmet, {
    contentSecurityPolicy: {
      directives: config.APP_URL.startsWith('https://')
        ? {}
        : { 'upgrade-insecure-requests': null },
    },
  });
  await app.register(cookie, { secret: config.AUTH_SECRET });
  await app.register(rateLimit, { global: true, max: 300, timeWindow: '1 minute' });

  app.setErrorHandler((error: FastifyError | ZodError, request, reply) => {
    if (error instanceof ZodError) {
      return reply.status(400).send({ error: 'validation_error', issues: error.issues });
    }
    const status = error.statusCode ?? 500;
    if (status >= 500) request.log.error(error);
    return reply.status(status).send({ error: status >= 500 ? 'internal_error' : error.message });
  });

  // API ────────────────────────────────────────────────────────────────
  await app.register(healthRoutes, { prefix: '/api' });

  // Web app (same origin) ──────────────────────────────────────────────
  const webDist = config.WEB_DIST ?? path.resolve(import.meta.dirname, '../../web/dist');
  const hasWeb = existsSync(path.join(webDist, 'index.html'));

  if (hasWeb) {
    await app.register(fastifyStatic, {
      root: webDist,
      setHeaders: (res, filePath) => {
        const hashed = filePath.includes(`${path.sep}assets${path.sep}`);
        res.header('Cache-Control', hashed ? 'public, max-age=31536000, immutable' : 'no-cache');
      },
    });
  }

  app.setNotFoundHandler((request, reply) => {
    if (request.url.startsWith('/api/') || !hasWeb) {
      return reply.status(404).send({ error: 'not_found' });
    }
    return reply.sendFile('index.html'); // client-side routing fallback
  });

  return app;
}
