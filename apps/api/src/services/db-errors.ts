import { HttpError } from '../errors.js';

/** Turns a unique-constraint violation (Prisma P2002) into a 409. */
export async function uniqueName<T>(write: Promise<T>): Promise<T> {
  try {
    return await write;
  } catch (error) {
    if ((error as { code?: unknown }).code === 'P2002') throw new HttpError(409, 'name_taken');
    throw error;
  }
}
