# Kontique

A calm, fast personal expense tracker for the phone first and the desktop second.
Self-hosted: one PostgreSQL, one app container, behind your own Traefik.

**Stack:** pnpm monorepo · Vite + React + TypeScript + Tailwind (own design system) · Fastify + Prisma + PostgreSQL · Zod · Vitest

```
apps/web         React single-page app (Vite)
apps/api         Fastify API; in production it also serves the built web app (same origin)
packages/shared  Code used by both: money utils, category tree, constants (Zod schemas from step 1)
docs/            Guides and decisions (see below)
```

## Documentation

| I want to…                                   | Read                                               |
| -------------------------------------------- | -------------------------------------------------- |
| set up my machine and work on the app        | [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)         |
| put a version online and collect feedback    | [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)           |
| see how everything looks (open in a browser) | [docs/design-system.html](docs/design-system.html) |
| understand the structure and the rules       | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)       |
| know what is planned, step by step           | [docs/ROADMAP.md](docs/ROADMAP.md)                 |
| see why things were decided                  | [docs/DECISIONS.md](docs/DECISIONS.md)             |
| import the CSV from the old app              | [docs/MIGRATION.md](docs/MIGRATION.md)             |
| learn what was wrong in the old app          | [docs/LEGACY_REVIEW.md](docs/LEGACY_REVIEW.md)     |
| continue the build with Claude               | [PROJECT_INSTRUCTIONS.md](PROJECT_INSTRUCTIONS.md) |

## The 2-minute start

Requirements: Git, Node 22+, pnpm (`corepack enable`), Docker.

```bash
pnpm install
cp .env.example .env                 # then set AUTH_SECRET:  openssl rand -base64 48
pnpm db:up                           # PostgreSQL in Docker
pnpm db:generate                     # generate the Prisma client
pnpm db:migrate --name init          # FIRST TIME ONLY: creates the first migration → commit it
pnpm db:seed                         # built-in categories (safe to repeat)
pnpm dev                             # http://localhost:5173  (API on :3000)
```

The Home page shows a live "server / database" status check, so you immediately see that all three parts talk to each other.
Design reference while developing: http://localhost:5173/design-system.html

## The commands you will use most

| Command                         | What it does                                                 |
| ------------------------------- | ------------------------------------------------------------ |
| `pnpm db:up` / `db:down`        | start / stop the development database (data is kept)         |
| `pnpm dev`                      | start API and web with live reload                           |
| `pnpm test`                     | run all tests                                                |
| `pnpm typecheck`                | check all TypeScript                                         |
| `pnpm build`                    | production build of web and API                              |
| `pnpm preview`                  | build, then run the production build locally on :3000        |
| `pnpm db:migrate --name <what>` | after changing `schema.prisma`: create and apply a migration |
| `pnpm design:build`             | regenerate the standalone `docs/design-system.html`          |
| `pnpm format`                   | format all files                                             |

More (resetting the database, testing on your phone, troubleshooting): [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).

## Going live (short version)

```bash
# on the server, in the project folder, with .env filled in
docker compose up -d --build
docker compose logs -f app
```

The full guide — DNS and Cloudflare, Traefik labels, creating users, a separate test instance for feedback,
updates, rollbacks, backups — is in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Status

Step 0 (foundation) is done; the next step is login and users. See [docs/ROADMAP.md](docs/ROADMAP.md).
