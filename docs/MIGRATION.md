# CSV import / export

Goal: reuse the legacy CSV format so you can test the rebuild with your real data, and make it more robust.

## Legacy format (what your current app exports)

Header (13 columns, comma separated):

```
Date,Time,Type,Amount,Account,Category,Subcategory,Tags,Transfer From Account,Transfer To Account,Payer,Payee,Notes
```

- `Type`: `expense` | `income` | `transfer`. `Amount` is signed (expenses negative), decimal point.
- `Date` = UTC calendar date (`YYYY-MM-DD`), `Time` = `HH:MM:SS` in the **server's** local time (a legacy quirk;
  see `LEGACY_REVIEW.md` #12). `Category`/`Subcategory` are the English names. `Tags` joined with `|`.
- A transfer is exported as two rows (negative leg on the source account, positive on the target), both carrying
  `Transfer From/To Account`.
- The legacy importer also accepted `;` delimiters, `DD.MM.YYYY` / `DD/MM/YYYY` dates, decimal commas, and `Time (UTC)`.

## v2 export

Same 13 columns in the same order (so the legacy app could still read it), plus 3 trailing columns:
`ID`, `Transfer Group`, `Currency`.

- `Date`/`Time` are in the **user's timezone** (one consistent rule); `Amount` is a plain decimal with a dot.
- UTF-8 with BOM (Excel-friendly), RFC 4180 quoting (embedded commas, quotes and newlines are safe), `\r\n` lines.
- Optional filters: date range, accounts. Streams the file; no size limit in practice.

## v2 import

1. **Parse** with a real CSV parser (not line splitting). Auto-detect delimiter (`,` `;` tab) and encoding (BOM).
   Header matching is case-insensitive; unknown columns are ignored; `Type`, `Amount`, `Account`, `Date` required.
2. **Normalise** each row: amount via `parseAmountToCents(value, userLanguage)`; date via ISO or `DD.MM.YYYY`
   (DD/MM/YYYY is assumed for slashes, as in the legacy importer — the preview shows how dates were read);
   time optional (defaults 12:00 to avoid day-shift surprises); interpreted in the user's timezone.
3. **Resolve**: accounts by name (case-insensitive; option "create missing accounts"); categories with
   `findCategoryKey(subcategory, category)` from `@kontique/shared` (English and German names; unknown → imported
   uncategorised with a warning); tags by title (created if missing, default colour).
4. **Transfers**: pair the two legs (same timestamp, opposite amounts, matching from/to accounts; or same
   `Transfer Group` if present) into one `transferGroupId`. An unpaired transfer row is reported as an error.
5. **Dry run first**: the UI/CLI shows counts (new / duplicates / errors / warnings), the first rows as read, per-account
   sums, and the date range. Nothing is written yet.
6. **Commit**: all-or-nothing in one DB transaction (chunked inside). Duplicate protection: rows with an `ID` that
   already exists are skipped; otherwise a fingerprint (account, instant, amount, counterparty, notes) is used,
   so importing the same file twice changes nothing.
7. **Report**: downloadable list of skipped/errored rows with line numbers and reasons.

Endpoints (step 6): `POST /api/transactions/import?dryRun=true|false` (body: CSV text, `text/csv`, 5 MB limit),
`GET /api/transactions/export`, `GET /api/transactions/import/template`.

## Reconciliation checklist for the live data test

Do this once after importing your real legacy export into a fresh database:

1. Row counts: legacy transactions vs imported (transfers count as 2 each).
2. Per-account **final balance**: legacy shows `startingBalance + sum`; set the new account's opening balance so that
   the total matches, then compare.
3. Monthly totals of income and expenses for the last 12 months.
4. Spot-check 10 transactions around midnight and month boundaries (timezone handling).
5. Every transfer: both legs exist, amounts cancel out across accounts.
6. Tags and category assignments on a sample of 20 rows.
7. Export from v2 and import into an empty database: zero differences (round trip).
   Record differences in `docs/LEGACY_REVIEW.md`; each unexplained difference blocks "v1 done".
