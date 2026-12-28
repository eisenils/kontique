# Roadmap

Work one step at a time. A step is done when its acceptance criteria pass, tests are green
(`pnpm typecheck && pnpm test && pnpm build`), docs are updated, and the status below is ticked.
Each step is sized for one focused Claude chat; if a step grows, split it.

**Standing rules for every step:** mobile first (375 px) and checked at 320/375/768/1280; every new or changed component or
screen gets an example in the design system (`apps/web/src/design-system`) and `pnpm design:build` is re-run; both languages;
both themes; both typefaces.

**Legend:** ✅ done · ⏭ next · ⬜ later

## v1 (faithful rebuild)

### ✅ Step 0 — Foundation

Monorepo, Docker (dev, local production test, prod with Traefik), Prisma schema, health endpoint, security headers,
static serving, Tailwind design tokens, app shell (sidebar / mobile tabs), i18n (en/de), theme and typeface switch
(brand font or system font), money utils, category tree, tests, the living design system (`docs/design-system.html`,
`/design-system.html`) with screens for login, first run, home, transactions and settings, and the dev/deploy guides.

### ⏭ Step 1 — Auth, login screen & first-run flow

- Prisma: nothing new (User, RefreshToken exist). Add `@node-rs/argon2`.
- API: `POST /api/auth/login`, `POST /api/auth/refresh`, `POST /api/auth/logout`, `GET /api/me`,
  `PATCH /api/me` (name, language, theme, timezone), `POST /api/me/password`.
- Cookies + rotation + reuse detection + Origin check + strict login rate limit (see ARCHITECTURE).
- CLI `src/cli.ts` (bundled as `dist/cli.js`): `user:create`, `user:list`, `user:reset-password`, `user:delete`.
  First user = OWNER.
- **Design is already done** (see "Login" and "First run" in the design system): `LoginView` and `WelcomeView` exist as
  presentational components. This step wires them up and polishes them with real states.
- Web: login page (`LoginView` + API; error and pending states, password manager friendly), auth context (`useMe`),
  protected routes, logout in sidebar/settings, change-password form in Settings, `User.font` added to `PATCH /me`.
- **First-run flow** (`/welcome`, shown once after the first sign-in, skippable on step 1): preferences
  (language, appearance, typeface) saved to the account; the "first account" screen is wired in step 3 when the
  accounts API exists. A `User.onboardedAt` timestamp (new migration) decides whether to show it.
- Shared: Zod schemas for auth/me payloads.
- **Accept:** cannot reach app pages logged out; refresh happens transparently; reused refresh token logs the
  family out; wrong password and unknown email look identical; login and first run are usable one-handed on a 375 px
  phone and fine at 1280 px in both languages and both themes; tests cover login, refresh rotation/reuse, Origin check,
  and the first-run redirect.

### ⬜ Step 2 — First deployment on the VPS

Prove the production path early with the small app: build and start with compose behind Traefik/Cloudflare, create
your user via CLI, log in, check cookies (`Secure`, same origin), `/api/health`, container healthcheck, restart
behaviour, `docker compose logs`. Fix compose/Dockerfile findings. Write `docs/DEPLOY.md` with the exact commands
that worked, including update and rollback.

- **Accept:** `https://<domain>` shows the app, login works, data survives `docker compose down && up`.

### ⬜ Step 3 — Accounts, tags, categories (and the first-account screen of the first-run flow)

- API: accounts CRUD (archive instead of delete when it has transactions) with **derived balances via SQL
  aggregate**; tags CRUD; `GET /api/categories` (tree with keys; labels come from shared).
- Web: Settings → Accounts, Tags (colour picker, chips); shared `Field`, `Input`, `Dialog/Sheet`, `Toast` components.
- **Accept:** every query is user-scoped (tests prove user B cannot read/modify user A's data); balance shown equals
  opening balance + sum of transactions (tested once transactions exist in step 4).

### ⬜ Step 4 — Transactions API

- Create / update / delete / duplicate for EXPENSE, INCOME, TRANSFER (pair) in DB transactions; validation of
  account/category/tag ownership; amounts in cents; `occurredAt` instants.
- List: keyset pagination (`occurredAt desc, id desc`), **server-side** sort (date, amount), filters
  (date range in user timezone, accounts, category, tags, text search on counterparty/notes), daily totals via
  aggregate endpoint. Index checks with `EXPLAIN` on realistic data (generate 50k rows via a seed script).
- **Accept:** list of 50k rows stays < 100 ms per page; editing/deleting one leg of a transfer edits/deletes both;
  tests for every rule in ARCHITECTURE "Data rules".

### ⬜ Step 5 — Transactions UI

- Transactions page: grouped by local day with daily totals, infinite scroll, filter bar (date-range presets +
  custom, account multi-select, search, tags), row actions (edit, duplicate, delete with confirm).
- Add/edit as a sheet on mobile and dialog on desktop: type switch, amount input (locale-aware), account(s),
  grouped category picker, date-time, counterparty, tags, notes. Optimistic updates with rollback.
- Dashboard: replace placeholders with real balance/income/expenses cards **from aggregate endpoints**.
- **Accept:** add/edit/delete work on a 375px screen without horizontal scroll; keyboard-usable; both languages.

### ⬜ Step 6 — CSV import / export + live data check

See `MIGRATION.md`. Export (improved legacy format), import with dry-run preview, duplicate protection,
transfer pairing, row-level error report. Then **import your real legacy export and reconcile** (checklist in
`MIGRATION.md`): per-account balances, monthly totals, counts, transfers.

- **Accept:** legacy CSV imports; export → import round-trips with zero differences; reconciliation checklist passes.

### ⬜ Step 7 — Analytics

Balance over time (per account + total, sampled server-side), expense breakdown by category with drill-down
(donut + list), income/expense comparison with previous period. Recharts (or visx) behind our own thin chart components
using design tokens. All data from aggregate endpoints.

- **Accept:** a one-year range with 50k transactions renders in under a second after data arrives.

### ⬜ Step 8 — Hardening & polish

Nightly `pg_dump` backup + documented restore (tested), PWA manifest + install prompt, a11y pass (axe), empty/error
states, Playwright smoke tests, optional GitHub Actions CI (`typecheck`, `test`, `build`), ESLint added to the repo,
dependency update routine.

## After v1 (priority order)

1. **Offline-first** — service worker (vite-plugin-pwa), cached reads, queued writes with idempotency keys and
   conflict rules (server wins on edit conflicts; creates never conflict).
2. **Recurring transactions** — rules (monthly/weekly/…), materialised by a job on the server, editable series.
3. **System backup in the UI** — one-click full export/import (JSON + CSV), scheduled backups, restore.
4. **Budgets** — per category/month, progress bars on Home.
5. **Household sharing** — `Household` + membership, shared accounts, per-account permissions.
   Also parked: registration/password-reset UI, custom categories, attachments, multiple currencies with FX.
