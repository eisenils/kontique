# Architecture

## Shape

```
Browser ──HTTPS──> Cloudflare ──> Traefik ──> app container (Fastify :3000)
                                                ├─ /api/*  JSON API
                                                └─ /*      built React app (index.html fallback)
                                              └──> db container (PostgreSQL, internal network only)
```

One origin for web and API: no CORS, simple cookies, one container to deploy.
In development Vite (:5173) proxies `/api` to the API (:3000), so it behaves the same.

## Monorepo

| Path              | Purpose                                                                                                                                                                                       |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/api`        | Fastify 5, Prisma 7 (`@prisma/adapter-pg`), Zod 4. `src/app.ts` builds the app (testable with `inject`), `src/server.ts` starts it, `src/seed.ts` seeds categories. Bundled with tsup.        |
| `apps/web`        | React 19, React Router, TanStack Query, i18next, Tailwind 4. Feature code under `src/features/<name>`; shared UI under `src/components/ui`; the living style guide under `src/design-system`. |
| `packages/shared` | TypeScript source consumed directly (no build step). Money utilities, category tree, constants, and — from step 1 — Zod schemas for every request/response so web and API cannot drift.       |

## Backend conventions

- **Layers:** route (HTTP, Zod validation) → service (business rules, Prisma) → Prisma. Routes stay thin.
  Layout: `src/routes/<feature>.ts`, `src/services/<feature>.ts`. Every route validates `params`, `query`, `body`
  with Zod from `@kontique/shared`; nothing reads `request.body` unvalidated.
- **Authorization:** every query on user-owned data includes `userId`. Never trust ids from the client:
  when a request references `accountId`/`categoryId`/`tagIds`, verify they belong to the user (the legacy app did not).
- **Transactions (DB):** multi-row writes (transfer pair, CSV import chunks) use `prisma.$transaction`.
- **Errors:** throw `HttpError(status, code)`; the global handler maps Zod errors to 400 and hides internals on 5xx.
- **Config:** only through `src/config.ts` (validated at boot). No `process.env` elsewhere.
- **Logging:** Fastify's pino logger. No secrets, no request bodies.

## Data rules (non-negotiable)

1. **Money is integer cents**, signed: expenses and outgoing transfer legs are negative. No floats anywhere
   (`Int` in the DB, `number` of cents in JSON). Conversion to/from text happens only at the edges with
   `parseAmountToCents` / `formatCents` from `@kontique/shared`.
2. **Balances are derived**: `account.openingBalanceCents + SUM(transactions.amountCents)` computed in SQL
   (`groupBy`/aggregate). There is no stored balance column to drift.
3. **Transfers = two rows** (one negative on the source account, one positive on the target) sharing a
   `transferGroupId`. Create, edit, and delete always handle both legs in one DB transaction.
4. **Time:** `occurredAt` is an absolute UTC instant. Day boundaries ("today", "this month", daily grouping,
   CSV date column) are computed in the user's `timezone` (default `Europe/Berlin`), never with
   `toISOString().split('T')`. All range filters are `[startInclusive, endExclusive)` instants.
5. **Categories** are a built-in tree seeded from `packages/shared/src/categories.ts`; DB rows carry a stable
   `key`, labels live in shared code (en/de). Custom categories are a later step.
6. **One currency per account** (`Account.currency`, default `EUR`). No FX conversion in v1; reports group per currency.
7. **Ownership:** every user-owned table has `userId`. Another user joining later needs no schema change;
   "household sharing" later adds a `Household` and a `householdId` on owned tables (additive migration).

## Auth (API: step 1a, web: step 1b)

- Email + password, `argon2id` hashes (via `@node-rs/argon2`).
- Short-lived access token + rotating refresh token, both `HttpOnly; Secure; SameSite=Lax; Path=/` cookies.
  Refresh tokens are stored hashed with a `familyId`; reuse of a rotated token revokes the whole family.
- Cookies are `Secure` exactly when `APP_URL` starts with `https://` (so local `http://localhost` testing works).
- CSRF: cookies are `SameSite=Lax`, state-changing routes accept only `application/json` and
  an `Origin` header equal to `APP_URL` (checked in a global hook). The client sends `{}` when there is nothing to send. No token juggling needed.
- `@fastify/rate-limit`: global 300/min/IP; login and refresh much stricter (login 10/15 min per IP+email,
  password change 10/15 min per IP, refresh 30/15 min per IP because it carries no email).
- Login errors never reveal whether an email exists. Timing-safe hash check even for unknown users.
- v1 has **no public registration**: users are created via CLI on the server
  (`docker compose exec app node dist/cli.js user:create …`, also `user:reset-password`, `user:list`).
  The first user becomes `OWNER`. A registration/reset UI is a later step.
- Client IP: `X-Forwarded-For` is trusted only from private-network proxies (D18).

## Frontend conventions

- **Mobile first.** Design and build at 375 px, then enhance with `sm:`/`lg:`. No horizontal page scroll, 44 px touch targets,
  safe-area insets for fixed bars, `min-h-dvh` instead of `100vh`. See `DESIGN_SYSTEM.md` → Responsive.
- **User preferences** (language, theme, typeface, timezone) live on the `User` row once logged in; until then (and on the
  login screen) they come from `localStorage` (`kq.lang`, `kq.theme`, `kq.font`).

- Server state via TanStack Query only (no copies in local state). One `api()` wrapper (`lib/api.ts`).
- Forms: react-hook-form + the shared Zod schema (`@hookform/resolvers/zod`).
- Text via i18next keys (`locales/en.json`, `de.json`), no hard-coded strings; categories via `categoryLabel()`.
- Styling: Tailwind with semantic tokens only (see `DESIGN_SYSTEM.md`). No raw colors in components.
- Lists that can grow (transactions) are paginated server-side (keyset) with infinite scroll;
  sums and charts come from aggregate endpoints, never from fetching "all transactions" to the browser.

## Testing

- `packages/shared` and `apps/api` and `apps/web`: Vitest. API tests use `app.inject` against a real
  PostgreSQL in CI/dev (a throwaway schema) once step 3 introduces real queries; until then Prisma is faked.
- A handful of Playwright smoke tests (login → add transaction → see it listed) arrive in step 9.
- Every bug fix gets a regression test.

## Deployment & operations

- `docker-compose.yml`: `db` (Postgres 17, volume) + `app` (built locally). Migrations run on container start.
- Backups (step 9): nightly `pg_dump` to a mounted directory + a restore test in the docs. The CSV export is a
  second, human-readable safety net.
- Health: `GET /api/health` (checks the DB), wired into the container healthcheck.
