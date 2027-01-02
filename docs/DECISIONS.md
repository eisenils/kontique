# Decisions

Short architecture decision log. Add a new entry whenever a decision changes the stack, the data model, or a rule
in `ARCHITECTURE.md`. Format: context → decision → consequences.

## D1 — Rebuild as a pnpm monorepo, step by step (2026-12-21)

The legacy app (CRA + Express + Prisma 6 + MUI) works but has performance and correctness problems
(`LEGACY_REVIEW.md`). A faithful rebuild first, then the backlog. Built in Claude chat, one roadmap step at a time.

## D2 — PostgreSQL, not SQLite

Single user today, but "another person joins my hosted version" must not trigger a rebuild. Postgres gives real
concurrency, `timestamptz`, proper aggregates for analytics, and the legacy data is already Postgres. Cost: one more
container; the dev DB is one `pnpm db:up`. Revisit only if backups/ops become a burden.

## D3 — Tailwind + own design system instead of MUI

MUI looks like stock Android and is heavy. Tailwind 4 with semantic tokens and a small set of own components
(Button, Card, SegmentedControl, …) gives a lighter, calmer, custom look and a smaller bundle. Complex widgets
(dialogs, popovers, selects, comboboxes) will use Radix primitives (headless) styled by us, added when first needed.

## D4 — One app container: Fastify serves the API and the built web app

Same origin without extra proxy config, one image to build, no nginx to maintain. Static files are cacheable
(hashed assets are immutable) and Cloudflare caches/compresses them at the edge.

## D5 — Fastify + Prisma 7 + Zod 4 (TypeScript everywhere)

Fastify is fast and has first-class schema/validation ergonomics; Prisma keeps migrations and types simple.
Prisma 7 uses the `prisma-client` generator (output in `apps/api/src/generated`, git-ignored) and a driver adapter
(`@prisma/adapter-pg`); configuration lives in `apps/api/prisma.config.ts`.

## D6 — Integer cents, derived balances, transfers as linked pairs

Removes the legacy drift bugs (stored `balance` updated by hand in several code paths). See `ARCHITECTURE.md`.

## D7 — `counterparty` replaces `payer`/`payee`

The UI only ever shows one of them depending on the transaction type. One column is simpler; CSV import/export
still reads/writes the legacy `Payer`/`Payee` columns.

## D8 — Category keys are stable, labels live in code

Legacy matched translations by normalized English names (`categoryKeyFromName`). Now each category has a stable
`key` (`food_and_drinks.groceries`); labels (en/de) live next to the tree in `packages/shared`.

## D9 — No public registration in v1; CLI user management

Smallest attack surface for a self-hosted app. UI for registration/password reset comes later.

## D10 — Tooling versions are pinned by `pnpm-lock.yaml` and `packageManager`

Upgrade deliberately (one PR/chat step), never implicitly in Docker builds (`--frozen-lockfile`).

## D11 — The product is called Kontique (2026-12-24)

Renamed from "PocketWise" before any real development: package scope `@kontique/*`, container/volume/database names,
env defaults and UI texts all use it. The old app is referred to as "legacy" / "PocketWise (legacy)" in the docs.
localStorage keys use the prefix `kq.`.

## D12 — Living design system, in code and as a single HTML file

`/design-system.html` (dev and production) renders the real components, tokens and full screens in phone/desktop frames, so
it cannot drift from the app. `pnpm design:build` produces the self-contained `docs/design-system.html` for sharing and for the
Claude project. Updating it is part of the definition of done for every UI change.

## D13 — Typeface is a user option: brand font or system font

Default is Kontique's own typeface (Manrope, self-hosted, no CDN); "System" uses the device's native UI font for an OS-native
feel. Implemented with one CSS variable (`--font-body`) switched by `data-font` on `<html>`; stored as `User.font`.

## D14 — Mobile first is a hard requirement

Most use is on a phone. Every screen is designed at 375 px, verified at 320/375/768/1280, and reviewed in the design system
frames before it is considered done.

## D15 — Sessions without a JWT library (2026-12-29)

Access token: a signed cookie (`userId.expiry`, 15 min) using `@fastify/cookie`. Refresh token: 32 random bytes, stored
as SHA-256, rotated on each use, 30 days sliding. Consequence: logout, password change and user deletion cannot recall
an access token already copied elsewhere; it expires within 15 minutes (a deleted user gets 401 on `/me` at once).
A lost refresh response makes the next attempt look like reuse, so that device has to sign in again.

## D16 — The CLI generates passwords (2026-12-29)

`user:create` and `user:reset-password` print a random password once. Nothing secret lands in shell history.

## D17 — Step 1 split into 1a (API) and 1b (web) (2026-12-29)

Smaller, separately testable changes.

## D18 — Trust only private-network proxies (2026-12-31)

`X-Forwarded-For` is accepted from loopback and private addresses only. Behind Cloudflare the app sees Cloudflare's
address, so per-visitor limiting is done by a Cloudflare WAF rule.

## D19 — One deployment guide (2026-12-31)

Step 2 updates `docs/DEPLOYMENT.md` instead of adding `docs/DEPLOY.md`.
