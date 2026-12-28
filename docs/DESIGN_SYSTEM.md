# Design system

**See it:** open [`design-system.html`](design-system.html) (a single file, works offline, double-click it) or, while developing,
<http://localhost:5173/design-system.html>. It shows the real components, colors, type, rules and complete screens in phone and
desktop frames. This document is the text behind it. If the two ever disagree, the code and the HTML win; fix the text.

**Feel:** calm, friendly, a little editorial. Money apps are usually cold and technical; Kontique should feel like a
well-kept notebook. Generous whitespace, soft rounded cards, one confident accent colour, large readable numbers.
No dense tables on mobile: rows become cards.

## How it is built

- Tokens live in `apps/web/src/index.css` (CSS variables + Tailwind `@theme`). Components live in
  `apps/web/src/components/ui` (generic) and `apps/web/src/features/*` (domain, e.g. `TransactionRow`).
- The style guide page is `apps/web/src/design-system/` (entry: `apps/web/design-system.html`). It imports the real
  components; screens are loaded in iframes at real widths so media queries behave exactly as on a device.
- `pnpm design:build` regenerates the shareable `docs/design-system.html`. Commit it with UI changes.
- **Definition of done for any UI work:** component or screen has an example in the design system, works at
  320–1280 px, in light and dark, with both typefaces and both languages.

## Tokens

Semantic colors only — components never use raw palette values.

| Token                                                    | Use                                                                                           |
| -------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `bg` / `surface` / `surface-2`                           | page / cards and inputs / subtle fills, hover                                                 |
| `border`                                                 | hairlines                                                                                     |
| `text` / `muted`                                         | primary / secondary text                                                                      |
| `primary`, `primary-hover`, `primary-soft`, `on-primary` | deep teal-green accent (continuity with the legacy #00C896, darkened for contrast)            |
| `positive` / `negative` / `warning`                      | income, errors and destructive actions, cautions. Expenses are **not** red: they stay neutral |

Dark mode swaps the variables under `.dark`. Contrast: text on `surface` ≥ 4.5:1 in both themes; check new colors before adding them.

- **Typeface:** a user option (Settings → Typeface). _Kontique_ = Manrope (variable, self-hosted via
  `@fontsource-variable/manrope`, no CDN); _System_ = the device's native UI font (`system-ui`), for an OS-native feel.
  Implemented as `--font-body`, switched by `data-font` on `<html>`. Amounts use `.money` (tabular figures).
- **Radius:** cards `rounded-card` (1.25rem), controls `rounded-control` (0.75rem), chips `rounded-full`.
- **Elevation:** `shadow-card` only. Borders do most of the separation.
- **Motion:** 150 ms color/opacity transitions and spinners. Respect `prefers-reduced-motion`.

## Responsive rules (mobile first, a hard requirement)

Most use is on a phone. Design at 375 px; everything must work from 320 px to wide desktop.

| Breakpoint | Width     | What changes                                                                                        |
| ---------- | --------- | --------------------------------------------------------------------------------------------------- |
| base       | 0–639 px  | one column, bottom tab bar, floating add button, bottom sheets, horizontally scrolling filter chips |
| `sm`       | ≥ 640 px  | more padding, stat cards in a row, dialogs instead of full-screen sheets                            |
| `lg`       | ≥ 1024 px | sidebar replaces the tab bar, add button moves to the page header, brand panel on login             |

1. No horizontal page scroll, ever (only deliberate chip rows and wide tables inside their own scroller).
2. Touch targets ≥ 44 px (`h-11`+); primary mobile actions 48 px; ≥ 8 px between targets.
3. Primary actions within thumb reach (bottom area on mobile). Inputs use 16 px text (no iOS zoom).
4. Respect safe areas: `env(safe-area-inset-*)` on bottom bars/sheets. Use `min-h-dvh`, never `100vh`.
5. Lists become cards/rows, not wide tables. Charts must be legible at 320 px.
6. Test at 320, 375, 768, 1280 px, light + dark, EN + DE (German is ~30% longer: wrap/truncate, no fixed widths).

## Components

Existing in `components/ui`: `Button` (primary/secondary/ghost/danger, md/lg), `Card`/`CardTitle`, `PageHeader`,
`EmptyState`, `SegmentedControl`, `Input`, `Field` (label + hint/error, accessible), `Badge`, `TagChip`, `FilterChip`,
`StatCard`, `Logo`/`BrandMark`. Layout: `AppShell` (sidebar + mobile tab bar).
Domain: `TransactionRow`, `DayHeader`. Screens: `LoginView`, `WelcomeView` (first run), Settings, Home/Transactions placeholders.

Planned (added with the feature that needs them, built on Radix primitives when behaviour is complex, always added to the
design system first or together): `AmountInput`, `Select`/`Combobox` (accounts, categories, tags), `Dialog`/`Sheet`
(sheet on mobile), `Toast`, `Skeleton`, `DateRangePicker`, `Tabs`, chart wrappers.

## Rules

1. Build a component once in `components/ui`, with a typed props API and keyboard/focus support; then reuse it. No one-off copies.
2. Every interactive element has a visible focus ring (global `:focus-visible`) and an accessible name.
3. Colors only via tokens. Income green, errors red, selection teal; nothing else carries meaning.
4. Empty, loading (skeleton) and error states are part of every screen's definition of done.
5. Every string through i18n. No hard-coded user-facing text outside the design system page itself.
6. Money: always `formatCents`, always `.money`, expenses neutral, income `+` and green, transfers muted.
