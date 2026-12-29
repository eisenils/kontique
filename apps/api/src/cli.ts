import { parseArgs } from 'node:util';
import { loadConfig } from './config.js';
import { createPrisma } from './db.js';
import { createUser, deleteUser, listUsers, resetPassword } from './services/user-admin.js';

const USAGE = `Usage:
  user:create --email <email> --name <name>
  user:list
  user:reset-password --email <email>
  user:delete --email <email> --yes      (deletes the user AND all their data)`;

const { values, positionals } = parseArgs({
  args: process.argv.slice(2).filter((arg) => arg !== '--'),
  allowPositionals: true,
  options: { email: { type: 'string' }, name: { type: 'string' }, yes: { type: 'boolean' } },
});

const prisma = createPrisma(loadConfig().DATABASE_URL);
const { email, name, yes } = values;

try {
  const command = positionals[0];
  if (command === 'user:create' && email && name) {
    const user = await createUser(prisma, email, name);
    console.log(`Created ${user.role} ${user.email}\nPassword (shown once): ${user.password}`);
  } else if (command === 'user:list') {
    console.table(await listUsers(prisma));
  } else if (command === 'user:reset-password' && email) {
    const user = await resetPassword(prisma, email);
    console.log(`New password for ${user.email} (shown once): ${user.password}`);
  } else if (command === 'user:delete' && email && yes) {
    console.log(`Deleted ${await deleteUser(prisma, email)}`);
  } else {
    console.error(USAGE);
    process.exitCode = 1;
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
