import { formatCents, type Language } from '@kontique/shared';
import { Plus, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { MemoryRouter, Route, Routes } from 'react-router';
import { AppShell } from '../components/layout/AppShell';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { FilterChip } from '../components/ui/FilterChip';
import { Input } from '../components/ui/Input';
import { PageHeader } from '../components/ui/PageHeader';
import { StatCard } from '../components/ui/StatCard';
import { LoginView } from '../features/auth/LoginView';
import { WelcomeView } from '../features/onboarding/WelcomeView';
import { DayHeader, TransactionRow } from '../features/transactions/TransactionRow';
import { SettingsPage } from '../pages/SettingsPage';
import { sampleDays } from './sample-data';
import { AccountSection } from '../features/settings/AccountSection';

export const PATTERNS = {
  login: 'Login',
  'welcome-1': 'First run · preferences',
  'welcome-2': 'First run · first account',
  home: 'Home',
  transactions: 'Transactions',
  settings: 'Settings',
  'login-error': 'Login · error',
  'welcome-live': 'First run · until step 3',
} as const;
export type PatternName = keyof typeof PATTERNS;

function useLanguage(): Language {
  return useTranslation().i18n.language === 'de' ? 'de' : 'en';
}

function HomeDemo() {
  const { t } = useTranslation();
  const language = useLanguage();
  const days = sampleDays(language, t);
  return (
    <>
      <PageHeader title={t('dashboard.title')} subtitle={t('dashboard.subtitle')} />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label={t('dashboard.balance')} value={formatCents(482035, { language })} />
        <StatCard
          label={t('dashboard.income')}
          value={formatCents(285000, { language })}
          tone="positive"
        />
        <StatCard label={t('dashboard.expenses')} value={formatCents(143270, { language })} />
      </div>
      <Card className="mt-4">
        <h2 className="text-sm font-semibold text-muted">{t('nav.transactions')}</h2>
        <div className="divide-y divide-border">
          {days
            .flatMap((d) => d.rows)
            .slice(0, 4)
            .map((row) => (
              <TransactionRow key={row.id} data={row} language={language} />
            ))}
        </div>
      </Card>
    </>
  );
}

function TransactionsDemo() {
  const { t } = useTranslation();
  const language = useLanguage();
  const days = sampleDays(language, t);
  return (
    <>
      <PageHeader
        title={t('transactions.title')}
        action={
          <Button className="hidden lg:inline-flex">
            <Plus className="size-4" aria-hidden /> {language === 'de' ? 'Hinzufügen' : 'Add'}
          </Button>
        }
      />
      <div className="relative mb-3">
        <Search
          className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted"
          aria-hidden
        />
        <Input
          className="pl-12"
          placeholder={language === 'de' ? 'Suchen' : 'Search'}
          aria-label="Search"
        />
      </div>
      <div className="-mx-4 mb-2 flex gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
        <FilterChip active>{language === 'de' ? 'Letzte 30 Tage' : 'Last 30 days'}</FilterChip>
        <FilterChip>{language === 'de' ? 'Alle Konten' : 'All accounts'}</FilterChip>
        <FilterChip>{language === 'de' ? 'Kategorie' : 'Category'}</FilterChip>
        <FilterChip>Tags</FilterChip>
      </div>
      <Card className="p-3 sm:p-4">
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
      {/* Mobile primary action: thumb-reachable, above the tab bar */}
      <button
        type="button"
        aria-label={language === 'de' ? 'Hinzufügen' : 'Add'}
        className="fixed right-4 bottom-24 z-20 grid size-14 place-items-center rounded-full bg-primary text-on-primary shadow-card lg:hidden"
      >
        <Plus className="size-6" aria-hidden />
      </button>
    </>
  );
}

function ShellDemo({ initial }: { initial: '/' | '/transactions' | '/settings' }) {
  return (
    <MemoryRouter initialEntries={[initial]}>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<HomeDemo />} />
          <Route path="transactions" element={<TransactionsDemo />} />
          <Route
            path="settings"
            element={<SettingsPage account={<AccountSection email="me@example.com" />} />}
          />
        </Route>
      </Routes>
    </MemoryRouter>
  );
}

function LoginErrorDemo() {
  const { t } = useTranslation();
  return <LoginView error={t('auth.invalid')} />;
}

/** A full screen, rendered alone (this is what the preview iframes load). */
export function PatternPage({ name }: { name: PatternName }) {
  switch (name) {
    case 'login':
      return <LoginView />;
    case 'welcome-1':
      return <WelcomeView initialStep={1} />;
    case 'welcome-2':
      return <WelcomeView initialStep={2} />;
    case 'home':
      return <ShellDemo initial="/" />;
    case 'transactions':
      return <ShellDemo initial="/transactions" />;
    case 'settings':
      return <ShellDemo initial="/settings" />;
    case 'login-error':
      return <LoginErrorDemo />;
    case 'welcome-live':
      return <WelcomeView accountStep={false} onSkip={() => undefined} />;
  }
}
