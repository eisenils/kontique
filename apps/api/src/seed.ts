// Idempotent: creates/updates the built-in category tree from packages/shared.
// Safe to run on every start (docker-entrypoint.sh does).
import { CATEGORY_TREE } from '@kontique/shared';
import { createPrisma } from './db.js';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is required');

const prisma = createPrisma(url);

try {
  let parentOrder = 0;
  for (const parent of CATEGORY_TREE) {
    const p = await prisma.category.upsert({
      where: { key: parent.key },
      update: { type: parent.type, sortOrder: parentOrder },
      create: { key: parent.key, type: parent.type, sortOrder: parentOrder },
    });
    parentOrder += 1;

    let childOrder = 0;
    for (const child of parent.children) {
      await prisma.category.upsert({
        where: { key: child.key },
        update: { type: parent.type, parentId: p.id, sortOrder: childOrder },
        create: { key: child.key, type: parent.type, parentId: p.id, sortOrder: childOrder },
      });
      childOrder += 1;
    }
  }
  console.log(`Seeded ${CATEGORY_TREE.length} category groups.`);
} finally {
  await prisma.$disconnect();
}
