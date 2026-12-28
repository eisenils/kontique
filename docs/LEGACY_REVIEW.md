# Legacy review

Findings from reading the current code (CRA + Express). Each item names where it lives and which roadmap step fixes it,
so the rebuild removes bugs instead of porting them. Do not copy legacy code; reproduce behaviour.

## Correctness

1. **Stored `Account.balance` updated by hand** in several places (`transactionService.updateAccountBalance`,
   CSV import `balance.increment`) while `GET /accounts` recomputes it differently. Imports, edits that change the
   account, and failures between writes drift. → derived balances (step 3).
2. **No DB transaction** around create/update/delete + balance update; a transfer's two inserts are not atomic. → step 4.
3. **Transfers are not kept in sync**: editing or deleting one leg does not touch the other; legs get notes like
   `Transfer from <accountId>` (leaks ids). → linked pair via `transferGroupId` (step 4).
4. **Amount handling on update** for transfers keeps raw sign; type changes can flip signs inconsistently. → step 4.
5. **Timezone/day bugs**: daily grouping and range filters use `toISOString().split('T')[0]` (UTC) while display uses
   local time; custom ranges can be off by one day east of UTC; CSV mixes UTC date with server-local time. → step 4/5/6.
6. **Sorting on paginated data is client-side** (`amount_*` sorts only the loaded pages) and the keyset cursor ignores
   amount sorting. → server-side sorting (step 4).
7. **Side effect during render**: `ExpensesPage` calls `setParentColorMap` inside `useMemo`. → step 7.
8. **Double layout**: `App` wraps all routes in `Layout`, and each route wraps again. → step 0/1 (fixed in `AppShell`).
9. **Category matching by normalised English names** (`categoryKeyFromName`); duplicate names ("Interests") collide. →
   stable keys (done in step 0).

## Security

10. **Missing ownership checks**: `createTransaction`/`updateTransaction` accept `accountId`, `categoryId`, `fromAccountId`,
    `toAccountId`, `tagIds` without verifying they belong to the user (tags are checked, accounts are not) → one user
    could write into another user's account. → step 4 (tests prove it).
11. **Login reveals whether the username exists** (`Invalid username` vs `Invalid credentials`); no rate limiting even
    though `express-rate-limit` is installed; refresh/logout have no CSRF protection; refresh tokens never cleaned up;
    cookie `domain` defaults to `localhost`. → step 1.
12. **Secrets in tracked env files** (`backend/.env.dev`, placeholder secrets committed). → `.env` only, never committed.

## Performance

13. `GET /accounts` loads every transaction of every account (`include: { transactions: true }`) to sum them. → SQL aggregate (step 3).
14. Dashboard/analytics fetch **all pages of all transactions** to the browser (`fetchAllTransactions`) and loop per day
    over all of them (O(days × n)); analytics balance chart loads the whole history. → aggregate endpoints (steps 5, 7).
15. CSV import does one query per row plus balance updates, sends the whole file as a JSON string, and splits lines
    naively (quoted newlines break). → streamed parse, chunked inserts (step 6).

## UX / maintainability

16. MUI "stock Android" look, heavy bundle, `alert()` for errors. → own design system, toasts (steps 0, 3).
17. Business logic in page components (dashboard balance math) → services/hooks + server aggregates.
18. Mixed translation key styles and locale handling in three places (`i18n`, `FormatLocaleContext`, settings). → one
    language setting on the user, `formatCents(language)` (done in step 0, saved to account in step 1).
19. Test suite is the CRA placeholder (`learn react`). → real tests in every step.
