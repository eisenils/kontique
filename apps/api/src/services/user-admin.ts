import { randomBytes } from 'node:crypto';
import { emailSchema, userNameSchema } from '@kontique/shared';
import type { PrismaClient } from '../db.js';
import { hashPassword } from './password.js';
import { revokeAllSessions } from './session.js';

/** Operations behind the CLI. Passwords are generated so they never end up in shell history. */
const generatePassword = () => randomBytes(15).toString('base64url');

export async function createUser(prisma: PrismaClient, rawEmail: string, rawName: string) {
  const email = emailSchema.parse(rawEmail);
  const name = userNameSchema.parse(rawName);
  if (await prisma.user.findUnique({ where: { email } })) {
    throw new Error(`A user with ${email} already exists.`);
  }
  const password = generatePassword();
  const role = (await prisma.user.count()) === 0 ? 'OWNER' : 'MEMBER';
  await prisma.user.create({
    data: { email, name, role, passwordHash: await hashPassword(password) },
  });
  return { email, role, password };
}

async function findByEmail(prisma: PrismaClient, rawEmail: string) {
  const email = emailSchema.parse(rawEmail);
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) throw new Error(`No user with ${email}.`);
  return user;
}

export async function resetPassword(prisma: PrismaClient, rawEmail: string) {
  const user = await findByEmail(prisma, rawEmail);
  const password = generatePassword();
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await hashPassword(password) },
  });
  await revokeAllSessions(prisma, user.id);
  return { email: user.email, password };
}

export function listUsers(prisma: PrismaClient) {
  return prisma.user.findMany({
    select: { email: true, name: true, role: true, createdAt: true },
    orderBy: { createdAt: 'asc' },
  });
}

export async function deleteUser(prisma: PrismaClient, rawEmail: string) {
  const user = await findByEmail(prisma, rawEmail);
  // Transactions first: Transaction → Account is ON DELETE RESTRICT.
  await prisma.$transaction([
    prisma.transaction.deleteMany({ where: { userId: user.id } }),
    prisma.user.delete({ where: { id: user.id } }),
  ]);
  return user.email;
}
