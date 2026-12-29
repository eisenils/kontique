import { randomBytes } from 'node:crypto';
import { hash, verify } from '@node-rs/argon2';

// argon2id is the library default.
export const hashPassword = (password: string) => hash(password);

let dummyHash: Promise<string> | undefined;

/** Always spends one argon2 verification, so unknown users take as long as wrong passwords. */
export async function verifyPassword(storedHash: string | undefined, password: string) {
  dummyHash ??= hashPassword(randomBytes(32).toString('hex'));
  const matches = await verify(storedHash ?? (await dummyHash), password);
  return storedHash !== undefined && matches;
}
