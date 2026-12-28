# Development guide

Everything you need to work on Kontique on your own machine. Commands are run in the project root unless stated.

## 1. One-time setup of your machine

| Tool    | Version | Check                    | Install                                                                                      |
| ------- | ------- | ------------------------ | -------------------------------------------------------------------------------------------- |
| Git     | any     | `git --version`          | your package manager / git-scm.com                                                           |
| Node.js | 22+     | `node -v`                | [nvm](https://github.com/nvm-sh/nvm): `nvm install 22` (the repo has an `.nvmrc`: `nvm use`) |
| pnpm    | 12      | `pnpm -v`                | `corepack enable` (the exact version is pinned in `package.json`)                            |
| Docker  | recent  | `docker compose version` | Docker Desktop (Mac/Windows) or Docker Engine + compose plugin (Linux)                       |

## 2. First start of the project

```bash
git clone <your-repo-url> kontique && cd kontique
pnpm install
cp .env.example .env
```

Open `.env` and set `AUTH_SECRET` to a long random string (`openssl rand -base64 48`).
The database defaults work as they are for development.

```bash
pnpm db:up                 # starts PostgreSQL in Docker on 127.0.0.1:5432
pnpm db:generate           # generates the Prisma client (apps/api/src/generated, not committed)
pnpm db:migrate --name init   # ONLY the very first time: creates apps/api/prisma/migrations/…_init
pnpm db:seed               # inserts the built-in categories (safe to run again)
pnpm dev                   # starts API (:3000) and web (:5173)
```

Open <http://localhost:5173>. You should see the app shell and, on Home, "Server: Running" and "Database: Running".

> **Commit the `prisma/migrations` folder** after the first `db:migrate`. The production container refuses to start
> without it, and `git status` will show it as new.

## 3. A normal working day

| Moment                | Command                                                                                 |
| --------------------- | --------------------------------------------------------------------------------------- |
| Start working         | `pnpm db:up` (only if Docker/the machine was restarted), then `pnpm dev`                |
| Stop the app          | `Ctrl+C` in the terminal running `pnpm dev`                                             |
| Stop the database     | `pnpm db:down` (your data stays in a Docker volume)                                     |
| Is the database up?   | `docker compose -f docker-compose.dev.yml ps`                                           |
| Before every commit   | `pnpm typecheck && pnpm test`                                                           |
| After pulling changes | `pnpm install`, and `pnpm db:migrate` if `schema.prisma` or `prisma/migrations` changed |

Web changes reload instantly; API changes restart the API automatically.

## 4. Command reference

| Command                             | Description                                                                       |
| ----------------------------------- | --------------------------------------------------------------------------------- |
| `pnpm dev`                          | API (tsx watch) + web (Vite) in parallel                                          |
| `pnpm build`                        | build web (`apps/web/dist`) and API (`apps/api/dist`)                             |
| `pnpm preview`                      | build, then run the production build on <http://localhost:3000> using your `.env` |
| `pnpm test`                         | all Vitest suites (shared, api, web)                                              |
| `pnpm typecheck`                    | `tsc --noEmit` everywhere                                                         |
| `pnpm format` / `pnpm format:check` | Prettier                                                                          |
| `pnpm db:up` / `pnpm db:down`       | start / stop the dev database container                                           |
| `pnpm db:generate`                  | regenerate the Prisma client                                                      |
| `pnpm db:migrate --name <name>`     | create + apply a migration from `schema.prisma` changes                           |
| `pnpm db:seed`                      | upsert built-in categories                                                        |
| `pnpm db:studio`                    | Prisma Studio, a browser UI for the data                                          |
| `pnpm design:build`                 | rebuild `docs/design-system.html`                                                 |
| `pnpm --filter @kontique/web test`  | tests of one package (also `@kontique/api`, `@kontique/shared`)                   |

## 5. Database workflows

**Change the data model**

1. Edit `apps/api/prisma/schema.prisma`.
2. `pnpm db:migrate --name describe_the_change` — creates the SQL migration, applies it, regenerates the client.
3. Commit schema **and** the new folder in `prisma/migrations`. Never edit a migration that was already applied or deployed;
   add a new one instead.

**Start over with an empty database** (deletes all development data)

```bash
docker compose -f docker-compose.dev.yml down -v
pnpm db:up && pnpm db:migrate && pnpm db:seed
```

**Look at the data**

```bash
pnpm db:studio                                                        # browser UI
docker compose -f docker-compose.dev.yml exec db psql -U kontique     # SQL prompt (\dt lists tables, \q quits)
```

## 6. Working on the UI (phone first)

- The **design system** is the reference for every screen and component: <http://localhost:5173/design-system.html>
  (switch theme, typeface and language at the top; scroll to "Screens" to see real pages in phone and desktop frames).
  When you add or change a component, update its example there. Then `pnpm design:build` refreshes the shareable
  `docs/design-system.html` (commit it).
- **Test on a real phone** on the same Wi-Fi: `pnpm --filter @kontique/web dev --host`, then open
  `http://<your-computer-ip>:5173` on the phone. The `/api` proxy keeps working.
- In the browser: DevTools → device toolbar. Always check 320, 375, 768 and 1280 px, light and dark, English and German.
- Rules to keep in mind: semantic color tokens only, all text through i18n (`apps/web/src/locales`), no horizontal page scroll.

## 7. Try the production build locally

Two ways, depending on what you want to check:

```bash
pnpm preview                                         # fast: built app + API on http://localhost:3000, uses your dev database
docker compose -f docker-compose.local.yml up --build   # exact production image + its own database, http://localhost:3000
docker compose -f docker-compose.local.yml down      # stop (add -v to delete its data)
```

Do the Docker variant before every release: it is the same image you will run on the server. (This needs your
`.env` with `AUTH_SECRET`, and the first migration committed.)

## 8. Git habits that keep this calm

- One branch per roadmap step (`step-1-auth`), small commits, merge when `pnpm typecheck && pnpm test && pnpm build` are green.
- Release = a tag on `main`: `git tag v0.1.0 && git push --tags`. Deploy tags to the server, not random commits.
- Never commit `.env`. `.env.example` documents every variable; keep it up to date when you add one.

## 9. Troubleshooting

| Symptom                                                              | Cause / fix                                                                                                                           |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `Cannot find module './generated/prisma/client'`                     | run `pnpm db:generate` (needed after a fresh clone)                                                                                   |
| `Invalid environment configuration … AUTH_SECRET`                    | `.env` missing or `AUTH_SECRET` shorter than 32 characters                                                                            |
| `ECONNREFUSED 127.0.0.1:5432` / Home shows "Database: Not reachable" | database not running → `pnpm db:up`; check `docker compose -f docker-compose.dev.yml ps`                                              |
| `port is already allocated` (5432)                                   | another PostgreSQL uses the port; stop it or change the published port in `docker-compose.dev.yml` and `DATABASE_URL`                 |
| `Cannot connect to the Docker daemon`                                | start Docker Desktop / `sudo systemctl start docker`                                                                                  |
| `pnpm: command not found` or wrong version                           | `corepack enable`, then reopen the terminal                                                                                           |
| Web shows "Server: Not reachable"                                    | the API is not running or crashed — look at the `pnpm dev` output                                                                     |
| `prisma migrate dev` asks to reset the database                      | the migration history and the database differ (usually after switching branches); in development answer yes, or reset as in section 5 |
| Fonts look different                                                 | Settings → Typeface switches between Kontique's font and the system font                                                              |
