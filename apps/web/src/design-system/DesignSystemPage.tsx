import { formatCents, type Font, type Language, type Theme } from '@kontique/shared';
import { Plus, Trash2 } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge, TagChip } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardTitle } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { Field } from '../components/ui/Field';
import { FilterChip } from '../components/ui/FilterChip';
import { Input } from '../components/ui/Input';
import { Logo } from '../components/ui/Logo';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { StatCard } from '../components/ui/StatCard';
import { DayHeader, TransactionRow } from '../features/transactions/TransactionRow';
import { getStoredFont, setFont } from '../lib/font';
import { setLanguage } from '../lib/i18n';
import { getStoredTheme, setTheme } from '../lib/theme';
import { PATTERNS, type PatternName } from './patterns';
import { sampleDays } from './sample-data';

/*
 * LIVING STYLE GUIDE. Everything here renders the real components from src/components and src/features,
 * so it cannot drift from the app. When you add or change a component, add or update its example here.
 * The screens at the bottom are real pages loaded in resizable iframes: they use the real responsive CSS.
 * Standalone copy for sharing: `pnpm design:build` → docs/design-system.html
 */

const TOKENS: { name: string; cssVar: string; usage: string }[] = [
  { name: 'bg', cssVar: '--bg', usage: 'Page background' },
  { name: 'surface', cssVar: '--surface', usage: 'Cards, inputs, sidebar' },
  { name: 'surface-2', cssVar: '--surface-2', usage: 'Subtle fills, hover, segmented control' },
  { name: 'border', cssVar: '--border', usage: 'Hairlines and dividers' },
  { name: 'text', cssVar: '--text', usage: 'Primary text' },
  { name: 'muted', cssVar: '--muted', usage: 'Secondary text, icons' },
  { name: 'primary', cssVar: '--primary', usage: 'Brand accent, primary actions, active nav' },
  { name: 'primary-hover', cssVar: '--primary-hover', usage: 'Hover state of primary' },
  { name: 'primary-soft', cssVar: '--primary-soft', usage: 'Tinted backgrounds, selected states' },
  { name: 'on-primary', cssVar: '--on-primary', usage: 'Text/icons on primary' },
  { name: 'positive', cssVar: '--positive', usage: 'Income' },
  { name: 'negative', cssVar: '--negative', usage: 'Errors, destructive actions' },
  { name: 'warning', cssVar: '--warning', usage: 'Cautions' },
];

function Section({
  id,
  title,
  intro,
  children,
}: {
  id: string;
  title: string;
  intro?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24 border-t border-border py-12 first:border-t-0">
      <h2 className="text-2xl font-extrabold tracking-tight">{title}</h2>
      {intro ? <p className="mt-2 max-w-2xl text-muted">{intro}</p> : null}
      <div className="mt-8">{children}</div>
    </section>
  );
}

function Demo({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="mb-8 last:mb-0">
      <h3 className="mb-3 text-xs font-bold tracking-wider text-muted uppercase">{label}</h3>
      {children}
    </div>
  );
}

function Swatches({ themeKey }: { themeKey: string }) {
  const [values, setValues] = useState<Record<string, string>>({});
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const style = getComputedStyle(document.documentElement);
      setValues(
        Object.fromEntries(TOKENS.map((t) => [t.name, style.getPropertyValue(t.cssVar).trim()])),
      );
    });
    return () => cancelAnimationFrame(id);
  }, [themeKey]);

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {TOKENS.map((token) => (
        <div
          key={token.name}
          className="flex items-center gap-4 rounded-control border border-border bg-surface p-3"
        >
          <span
            className="size-14 shrink-0 rounded-xl border border-border"
            style={{ background: `var(${token.cssVar})` }}
          />
          <div className="min-w-0">
            <div className="font-bold">{token.name}</div>
            <div className="text-sm text-muted">{token.usage}</div>
            <code className="block truncate text-xs text-muted/80">{values[token.name]}</code>
          </div>
        </div>
      ))}
    </div>
  );
}

function Frame({
  pattern,
  device,
  appearance,
}: {
  pattern: PatternName;
  device: 'mobile' | 'desktop';
  appearance: { theme: Theme; font: Font; lang: Language };
}) {
  const query = new URLSearchParams({ pattern, ...appearance });
  const src = `${location.pathname}?${query.toString()}`;
  const mobile = device === 'mobile';
  const scale = 0.55;
  const width = mobile ? 390 : 1280;
  const height = mobile ? 780 : 800;

  return (
    <figure className="shrink-0">
      <div
        className="overflow-hidden rounded-[1.75rem] border-4 border-border bg-bg shadow-card"
        style={{
          width: (mobile ? width : width * scale) + 8,
          height: (mobile ? height : height * scale) + 8,
          maxWidth: '100%',
        }}
      >
        <iframe
          title={`${PATTERNS[pattern]} (${device})`}
          src={src}
          loading="lazy"
          style={{
            width,
            height,
            border: 0,
            ...(mobile ? {} : { transform: `scale(${scale})`, transformOrigin: 'top left' }),
          }}
        />
      </div>
      <figcaption className="mt-2 text-center text-xs text-muted">
        {mobile ? 'Mobile · 390 px' : 'Desktop · 1280 px (shown at 55%)'}
      </figcaption>
    </figure>
  );
}

export function DesignSystemPage() {
  const { t, i18n } = useTranslation();
  const language: Language = i18n.language === 'de' ? 'de' : 'en';
  const [theme, setThemeState] = useState<Theme>(getStoredTheme);
  const [font, setFontState] = useState<Font>(getStoredFont);
  const days = sampleDays(language, t);

  const sections = [
    ['principles', 'Principles'],
    ['colors', 'Colors'],
    ['type', 'Typography'],
    ['shape', 'Shape'],
    ['buttons', 'Buttons'],
    ['forms', 'Forms'],
    ['data', 'Data display'],
    ['responsive', 'Responsive'],
    ['screens', 'Screens'],
  ];

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 border-b border-border bg-surface/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 sm:px-8">
          <Logo tagline="Design system" />
          <nav
            aria-label="Sections"
            className="order-3 -mx-1 flex w-full gap-1 overflow-x-auto lg:order-none lg:mx-0 lg:w-auto"
          >
            {sections.map(([id, label]) => (
              <a
                key={id}
                href={`#${id}`}
                className="rounded-full px-3 py-1.5 text-sm font-semibold whitespace-nowrap text-muted hover:bg-surface-2 hover:text-text"
              >
                {label}
              </a>
            ))}
          </nav>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <SegmentedControl
              label="Theme"
              value={theme}
              options={[
                { value: 'light', label: 'Light' },
                { value: 'dark', label: 'Dark' },
                { value: 'system', label: 'Auto' },
              ]}
              onChange={(v) => {
                setTheme(v);
                setThemeState(v);
              }}
            />
            <SegmentedControl
              label="Typeface"
              value={font}
              options={[
                { value: 'brand', label: 'Kontique' },
                { value: 'system', label: 'System' },
              ]}
              onChange={(v) => {
                setFont(v);
                setFontState(v);
              }}
            />
            <SegmentedControl
              label="Language"
              value={language}
              options={[
                { value: 'en', label: 'EN' },
                { value: 'de', label: 'DE' },
              ]}
              onChange={(v) => void setLanguage(v)}
            />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 pb-24 sm:px-8">
        <div className="py-12">
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
            Kontique design system
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-muted">
            The single reference for how Kontique looks and behaves. Every example below is the real
            component, so what you see here is what ships. Switch theme, typeface and language above
            and watch everything follow.
          </p>
        </div>

        <Section id="principles" title="Principles">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              [
                'Calm',
                'Quiet colors, generous space, one accent. Money is serious enough; the interface does not need to shout.',
              ],
              [
                'Phone first',
                'Designed at 375 px, then enhanced. Thumb-reachable actions, 44 px touch targets, no horizontal scrolling.',
              ],
              [
                'Human',
                'Plain words, friendly shapes, no accounting jargon. Numbers are large, aligned and easy to scan.',
              ],
              [
                'Consistent',
                'Semantic tokens and shared components only. If it is not here, we add it here first.',
              ],
            ].map(([title, text]) => (
              <Card key={title}>
                <h3 className="font-extrabold">{title}</h3>
                <p className="mt-2 text-sm text-muted">{text}</p>
              </Card>
            ))}
          </div>
        </Section>

        <Section
          id="colors"
          title="Colors"
          intro="Semantic tokens that swap between light and dark. Components never use raw color values."
        >
          <Swatches themeKey={`${theme}-${font}`} />
          <Demo label="Meaning of color in money screens">
            <div className="mt-8 flex flex-wrap gap-3">
              <Badge tone="positive">Income is green</Badge>
              <Badge>Expenses stay neutral</Badge>
              <Badge tone="negative">Red is for errors and destructive actions only</Badge>
              <Badge tone="primary">Teal marks what is selected or primary</Badge>
            </div>
          </Demo>
        </Section>

        <Section
          id="type"
          title="Typography"
          intro="Kontique's own typeface (Manrope) or the device's native font — a user setting. Amounts use tabular figures so columns line up."
        >
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="flex flex-col gap-6">
              <Demo label="Display · 4xl / extrabold">
                <p className="text-4xl font-extrabold tracking-tight">
                  Your money, calmly organised.
                </p>
              </Demo>
              <Demo label="Page title · 3xl / extrabold">
                <p className="text-3xl font-extrabold tracking-tight">Transactions</p>
              </Demo>
              <Demo label="Section title · lg / bold">
                <p className="text-lg font-bold">Recent activity</p>
              </Demo>
              <Demo label="Body · base / regular">
                <p>Groceries and transport made up most of this month's spending.</p>
              </Demo>
              <Demo label="Secondary · sm / muted">
                <p className="text-sm text-muted">Food &amp; Drinks · Checking account</p>
              </Demo>
              <Demo label="Caption · xs / muted">
                <p className="text-xs text-muted">Updated 2 minutes ago</p>
              </Demo>
            </Card>
            <Card className="flex flex-col gap-6">
              <Demo label="Amount, hero · 3xl / extrabold / tabular">
                <p className="money text-3xl font-extrabold">{formatCents(482035, { language })}</p>
              </Demo>
              <Demo label="Amount, list · base / extrabold / tabular">
                <div className="money flex flex-col gap-1 font-extrabold">
                  <span className="text-positive">
                    {formatCents(285000, { language, signDisplay: 'always' })}
                  </span>
                  <span>{formatCents(-2349, { language })}</span>
                  <span className="text-muted">{formatCents(-50000, { language })}</span>
                </div>
              </Demo>
              <Demo label="Rules">
                <ul className="list-disc space-y-1 pl-5 text-sm text-muted">
                  <li>Body text never smaller than 16 px; secondary 14 px; captions 12 px.</li>
                  <li>Inputs are 16 px so iOS does not zoom on focus.</li>
                  <li>
                    Titles are tight (tracking-tight), labels are semibold, numbers are extrabold.
                  </li>
                  <li>
                    German runs about 30% longer: allow wrapping and truncation, never fixed widths.
                  </li>
                </ul>
              </Demo>
            </Card>
          </div>
        </Section>

        <Section id="shape" title="Shape &amp; elevation">
          <div className="flex flex-wrap gap-6">
            <div className="grid h-28 w-44 place-items-center rounded-card border border-border bg-surface shadow-card text-sm font-semibold">
              Card · rounded-card + shadow-card
            </div>
            <div className="grid h-28 w-44 place-items-center rounded-control border border-border bg-surface text-sm font-semibold">
              Control · rounded-control
            </div>
            <div className="grid h-28 w-44 place-items-center rounded-full border border-border bg-surface text-sm font-semibold">
              Chip · rounded-full
            </div>
          </div>
          <p className="mt-6 max-w-2xl text-sm text-muted">
            Borders separate more than shadows do. One shadow level exists (cards). Motion is
            limited to 150 ms color/opacity transitions.
          </p>
        </Section>

        <Section id="buttons" title="Buttons">
          <Demo label="Variants">
            <div className="flex flex-wrap items-center gap-3">
              <Button>Primary</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="danger">
                <Trash2 className="size-4" aria-hidden /> Delete
              </Button>
              <Button disabled>Disabled</Button>
            </div>
          </Demo>
          <Demo label="Sizes · md 40 px (desktop) · lg 48 px (main mobile actions)">
            <div className="flex flex-wrap items-center gap-3">
              <Button size="md">
                <Plus className="size-4" aria-hidden /> Add transaction
              </Button>
              <Button size="lg">
                <Plus className="size-5" aria-hidden /> Add transaction
              </Button>
            </div>
          </Demo>
          <Demo label="Filter chips">
            <div className="flex flex-wrap gap-2">
              <FilterChip active>Last 30 days</FilterChip>
              <FilterChip>All accounts</FilterChip>
              <FilterChip>Category</FilterChip>
            </div>
          </Demo>
          <Demo label="Segmented control">
            <SegmentedControl
              label="Demo"
              value="a"
              options={[
                { value: 'a', label: 'Expense' },
                { value: 'b', label: 'Income' },
                { value: 'c', label: 'Transfer' },
              ]}
              onChange={() => undefined}
            />
          </Demo>
        </Section>

        <Section
          id="forms"
          title="Forms"
          intro="Every control sits in a Field (label, hint, error). Controls are 48 px tall for thumbs."
        >
          <div className="grid max-w-3xl gap-6 sm:grid-cols-2">
            <Field label="Account name" hint="Shown everywhere you pick an account.">
              {(p) => <Input {...p} placeholder="e.g. Checking account" />}
            </Field>
            <Field label="Amount" optionalLabel="optional">
              {(p) => <Input {...p} inputMode="decimal" placeholder="0,00" />}
            </Field>
            <Field label="Email" error="That doesn't look like an email address.">
              {(p) => <Input {...p} defaultValue="nils@" />}
            </Field>
            <Field label="Currency">
              {(p) => <Input {...p} value="EUR · Euro" disabled readOnly />}
            </Field>
          </div>
        </Section>

        <Section id="data" title="Data display">
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard label={t('dashboard.balance')} value={formatCents(482035, { language })} />
            <StatCard
              label={t('dashboard.income')}
              value={formatCents(285000, { language })}
              tone="positive"
            />
            <StatCard label={t('dashboard.expenses')} value={formatCents(143270, { language })} />
          </div>
          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            <Card className="p-3 sm:p-4">
              <CardTitle className="px-1">Transaction list</CardTitle>
              {days.map((day) => (
                <section key={day.label}>
                  <DayHeader label={day.label} totalLabel={day.totalLabel} />
                  <div className="divide-y divide-border">
                    {day.rows.map((row) => (
                      <TransactionRow key={row.id} data={row} language={language} />
                    ))}
                  </div>
                </section>
              ))}
            </Card>
            <div className="flex flex-col gap-6">
              <Card>
                <CardTitle>Badges &amp; tags</CardTitle>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Badge>Neutral</Badge>
                  <Badge tone="primary">Primary</Badge>
                  <Badge tone="positive">Positive</Badge>
                  <Badge tone="negative">Negative</Badge>
                  <TagChip title="Weekly" color="#0f766e" />
                  <TagChip title="Subscription" color="#7c3aed" />
                  <TagChip title="Shared" color="#d97706" />
                </div>
                <p className="mt-4 text-sm text-muted">
                  Tags use the user's own color, tinted so text stays readable in both themes.
                </p>
              </Card>
              <Card className="p-0 sm:p-0">
                <EmptyState
                  icon={Plus}
                  title="Nothing here yet"
                  text="Empty states say what will appear and offer the next action."
                  action={<Button>Add first item</Button>}
                />
              </Card>
            </div>
          </div>
        </Section>

        <Section
          id="responsive"
          title="Responsive rules"
          intro="Most use is on a phone. Every screen is designed at 375 px first and must work from 320 px up."
        >
          <div className="overflow-x-auto rounded-card border border-border bg-surface">
            <table className="w-full min-w-[34rem] text-left text-sm">
              <thead className="bg-surface-2 text-muted">
                <tr>
                  <th className="p-3">Breakpoint</th>
                  <th className="p-3">Width</th>
                  <th className="p-3">What changes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                <tr>
                  <td className="p-3 font-bold">base</td>
                  <td className="p-3">0–639 px</td>
                  <td className="p-3">
                    Single column. Bottom tab bar. Floating add button. Sheets slide up. Filter
                    chips scroll horizontally.
                  </td>
                </tr>
                <tr>
                  <td className="p-3 font-bold">sm</td>
                  <td className="p-3">≥ 640 px</td>
                  <td className="p-3">
                    More padding, stat cards in a row, dialogs instead of full-screen sheets.
                  </td>
                </tr>
                <tr>
                  <td className="p-3 font-bold">lg</td>
                  <td className="p-3">≥ 1024 px</td>
                  <td className="p-3">
                    Sidebar replaces tab bar. Add button moves into the page header. Brand panel on
                    the login screen.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <ul className="mt-6 grid max-w-4xl list-disc gap-x-10 gap-y-2 pl-5 text-sm text-muted sm:grid-cols-2">
            <li>
              No horizontal scrolling of the page, ever (only deliberate chip rows and wide tables
              inside their own scroller).
            </li>
            <li>
              Touch targets at least 44 px; primary mobile actions 48 px; space between targets ≥ 8
              px.
            </li>
            <li>Primary actions within thumb reach (bottom of the screen on mobile).</li>
            <li>
              Respect safe areas (<code>env(safe-area-inset-*)</code>) for bottom bars and sheets.
            </li>
            <li>
              Use <code>min-h-dvh</code>, not <code>100vh</code>, so mobile browser bars do not clip
              content.
            </li>
            <li>Lists become cards/rows, not wide tables. Charts must be legible at 320 px.</li>
            <li>
              Test every screen at 320, 375, 768 and 1280 px, light and dark, English and German.
            </li>
          </ul>
        </Section>

        <Section
          id="screens"
          title="Screens"
          intro="Real screens loaded in frames at real device widths, so the responsive behavior is genuine. Click around inside the frames."
        >
          <div className="flex flex-col gap-16">
            {(Object.keys(PATTERNS) as PatternName[]).map((name) => (
              <div key={name}>
                <h3 className="mb-4 text-lg font-bold">{PATTERNS[name]}</h3>
                <div className="flex flex-wrap items-start gap-8 overflow-x-auto pb-2">
                  <Frame
                    pattern={name}
                    device="mobile"
                    appearance={{ theme, font, lang: language }}
                  />
                  <Frame
                    pattern={name}
                    device="desktop"
                    appearance={{ theme, font, lang: language }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Section>
      </main>
    </div>
  );
}
