import type { Me, UpdateMeInput } from '@kontique/shared';
import { meSchema } from '@kontique/shared';
import type { PrismaClient } from '../db.js';
import { HttpError } from '../errors.js';
import { hashPassword, verifyPassword } from './password.js';
import { revokeAllSessions } from './session.js';

async function findById(prisma: PrismaClient, id: string) {
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) throw new HttpError(401, 'unauthorized');
  return user;
}

/** Whitelists the public fields; the password hash never leaves the service layer. */
function toMe(user: Awaited<ReturnType<typeof findById>>): Me {
  return meSchema.parse({ ...user, onboardedAt: user.onboardedAt?.toISOString() ?? null });
}

export async function getMe(prisma: PrismaClient, userId: string) {
  return toMe(await findById(prisma, userId));
}

export async function updateMe(prisma: PrismaClient, userId: string, input: UpdateMeInput) {
  const current = await findById(prisma, userId);
  const { onboarded, ...fields } = input;
  const user = await prisma.user.update({
    where: { id: userId },
    data: { ...fields, ...(onboarded && !current.onboardedAt ? { onboardedAt: new Date() } : {}) },
  });
  return toMe(user);
}

export async function changePassword(
  prisma: PrismaClient,
  userId: string,
  currentPassword: string,
  newPassword: string,
) {
  const user = await findById(prisma, userId);
  if (!(await verifyPassword(user.passwordHash, currentPassword))) {
    // 400, not 401: the session is fine, so the client must not try to refresh or log out.
    throw new HttpError(400, 'wrong_password');
  }
  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash: await hashPassword(newPassword) },
  });
  await revokeAllSessions(prisma, userId);
}
