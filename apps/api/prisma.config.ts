import { defineConfig } from 'prisma/config';

// DATABASE_URL comes from the environment: the root .env in development (via dotenv-cli),
// docker-compose in production. `prisma generate` does not need a live database.
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx src/seed.ts',
  },
  datasource: {
    url: process.env.DATABASE_URL ?? 'postgresql://kontique:kontique@localhost:5432/kontique',
  },
});
