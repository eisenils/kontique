import { createAccountSchema, idParamsSchema, updateAccountSchema } from '@kontique/shared';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { requireUserId } from '../cookies.js';
import {
  createAccount,
  listAccounts,
  removeAccount,
  updateAccount,
} from '../services/accounts.js';

export const accountRoutes: FastifyPluginAsync = async (app) => {
  app.get('/accounts', async (request) => listAccounts(app.prisma, requireUserId(request)));

  app.post('/accounts', async (request, reply) => {
    const userId = requireUserId(request);
    const account = await createAccount(app.prisma, userId, createAccountSchema.parse(request.body));
    return reply.status(201).send(account);
  });

  app.patch('/accounts/:id', async (request) => {
    const userId = requireUserId(request);
    const { id } = idParamsSchema.parse(request.params);
    return updateAccount(app.prisma, userId, id, updateAccountSchema.parse(request.body));
  });

  app.delete('/accounts/:id', async (request) => {
    const userId = requireUserId(request);
    const { id } = idParamsSchema.parse(request.params);
    z.strictObject({}).parse(request.body);
    return removeAccount(app.prisma, userId, id);
  });
};
