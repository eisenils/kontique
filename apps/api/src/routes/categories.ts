import type { CategoryNode } from '@kontique/shared';
import type { FastifyPluginAsync } from 'fastify';
import { requireUserId } from '../cookies.js';

export const categoryRoutes: FastifyPluginAsync = async (app) => {
  // Built-in categories are global, so there is nothing to scope by user; sign-in is still required.
  app.get('/categories', async (request): Promise<CategoryNode[]> => {
    requireUserId(request);
    const rows = await app.prisma.category.findMany({ orderBy: { sortOrder: 'asc' } });
    const toNode = (row: (typeof rows)[number]): CategoryNode => ({
      id: row.id,
      key: row.key,
      type: row.type,
      children: rows.filter((child) => child.parentId === row.id).map(toNode),
    });
    return rows.filter((row) => row.parentId === null).map(toNode);
  });
};
