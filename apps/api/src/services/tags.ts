import type { CreateTagInput, UpdateTagInput } from '@kontique/shared';
import type { PrismaClient } from '../db.js';
import { HttpError } from '../errors.js';
import { uniqueName } from './db-errors.js';

const select = { id: true, title: true, color: true } as const;

export function listTags(prisma: PrismaClient, userId: string) {
  return prisma.tag.findMany({ where: { userId }, select, orderBy: { title: 'asc' } });
}

export function createTag(prisma: PrismaClient, userId: string, input: CreateTagInput) {
  return uniqueName(prisma.tag.create({ data: { ...input, userId }, select }));
}

export async function updateTag(
  prisma: PrismaClient,
  userId: string,
  id: string,
  input: UpdateTagInput,
) {
  await uniqueName(prisma.tag.updateMany({ where: { id, userId }, data: input }));
  const tag = await prisma.tag.findFirst({ where: { id, userId }, select });
  if (!tag) throw new HttpError(404, 'not_found');
  return tag;
}

export async function removeTag(prisma: PrismaClient, userId: string, id: string) {
  const { count } = await prisma.tag.deleteMany({ where: { id, userId } });
  if (count === 0) throw new HttpError(404, 'not_found');
}
