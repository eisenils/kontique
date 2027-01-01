import { createTagSchema, idParamsSchema, updateTagSchema } from '@kontique/shared';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { requireUserId } from '../cookies.js';
import { createTag, listTags, removeTag, updateTag } from '../services/tags.js';

export const tagRoutes: FastifyPluginAsync = async (app) => {
  app.get('/tags', async (request) => listTags(app.prisma, requireUserId(request)));

  app.post('/tags', async (request, reply) => {
    const userId = requireUserId(request);
    const tag = await createTag(app.prisma, userId, createTagSchema.parse(request.body));
    return reply.status(201).send(tag);
  });

  app.patch('/tags/:id', async (request) => {
    const userId = requireUserId(request);
    const { id } = idParamsSchema.parse(request.params);
    return updateTag(app.prisma, userId, id, updateTagSchema.parse(request.body));
  });

  app.delete('/tags/:id', async (request, reply) => {
    const userId = requireUserId(request);
    const { id } = idParamsSchema.parse(request.params);
    z.strictObject({}).parse(request.body);
    await removeTag(app.prisma, userId, id);
    return reply.status(204).send();
  });
};
