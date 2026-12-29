import { createHash, randomBytes, randomUUID } from 'node:crypto';
import type { PrismaClient } from '../db.js';
import { HttpError } from '../errors.js';

export const ACCESS_TTL_SECONDS = 15 * 60;
export const REFRESH_TTL_SECONDS = 30 * 24 * 60 * 60;

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

export async function issueRefreshToken(
  prisma: PrismaClient,
  userId: string,
  userAgent: string | undefined,
  familyId: string = randomUUID(),
) {
  const token = randomBytes(32).toString('base64url');
  await prisma.refreshToken.create({
    data: {
      userId,
      familyId,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + REFRESH_TTL_SECONDS * 1000),
      userAgent: userAgent?.slice(0, 200) ?? null,
    },
  });
  return token;
}

/** Exchanges a refresh token for a new one. A second use of the same token revokes its family. */
export async function rotateRefreshToken(
  prisma: PrismaClient,
  token: string,
  userAgent: string | undefined,
) {
  const row = await prisma.refreshToken.findUnique({ where: { tokenHash: hashToken(token) } });
  if (!row || row.expiresAt <= new Date()) throw new HttpError(401, 'unauthorized');

  // Atomic claim: of two concurrent requests with the same token only one gets count 1.
  const claimed = await prisma.refreshToken.updateMany({
    where: { id: row.id, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  if (claimed.count !== 1) {
    await revokeFamily(prisma, row.familyId);
    throw new HttpError(401, 'unauthorized');
  }
  const next = await issueRefreshToken(prisma, row.userId, userAgent, row.familyId);
  return { userId: row.userId, token: next };
}

async function revokeFamily(prisma: PrismaClient, familyId: string) {
  await prisma.refreshToken.updateMany({
    where: { familyId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function endSession(prisma: PrismaClient, token: string) {
  const row = await prisma.refreshToken.findUnique({ where: { tokenHash: hashToken(token) } });
  if (row) await revokeFamily(prisma, row.familyId);
}

export async function revokeAllSessions(prisma: PrismaClient, userId: string) {
  await prisma.refreshToken.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function deleteExpiredTokens(prisma: PrismaClient, userId: string) {
  await prisma.refreshToken.deleteMany({ where: { userId, expiresAt: { lte: new Date() } } });
}
