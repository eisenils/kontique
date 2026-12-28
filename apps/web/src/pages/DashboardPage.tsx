import { CheckCircle2, CircleAlert, Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Card, CardTitle } from '../components/ui/Card';
import { PageHeader } from '../components/ui/PageHeader';
import { useHealth } from '../hooks/useHealth';

function Stat({ label }: { label: string }) {
  const { t } = useTranslation();
  return (
    <Card>
      <CardTitle>{label}</CardTitle>
      <p className="money mt-3 text-3xl font-extrabold text-muted/60">—</p>
      <p className="mt-2 text-xs text-muted">{t('dashboard.soon')}</p>
    </Card>
  );
}

function StatusRow({ label, state }: { label: string; state: 'checking' | 'up' | 'down' }) {
  const { t } = useTranslation();
  return (
    <li className="flex items-center justify-between py-3">
      <span className="font-semibold">{label}</span>
      <span className="flex items-center gap-2 text-sm">
        {state === 'checking' && (
          <>
            <Loader2 className="size-4 animate-spin text-muted" aria-hidden />
            <span className="text-muted">{t('dashboard.status.checking')}</span>
          </>
        )}
        {state === 'up' && (
          <>
            <CheckCircle2 className="size-4 text-positive" aria-hidden />
            <span className="text-positive">{t('dashboard.status.up')}</span>
          </>
        )}
        {state === 'down' && (
          <>
            <CircleAlert className="size-4 text-negative" aria-hidden />
            <span className="text-negative">{t('dashboard.status.down')}</span>
          </>
        )}
      </span>
    </li>
  );
}

export function DashboardPage() {
  const { t } = useTranslation();
  const { data, isPending } = useHealth();

  const api = isPending ? 'checking' : data ? 'up' : 'down';
  const db = isPending ? 'checking' : data?.db === 'up' ? 'up' : 'down';

  return (
    <>
      <PageHeader title={t('dashboard.title')} subtitle={t('dashboard.subtitle')} />
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label={t('dashboard.balance')} />
        <Stat label={t('dashboard.income')} />
        <Stat label={t('dashboard.expenses')} />
      </div>
      <Card className="mt-4">
        <CardTitle>{t('dashboard.status.title')}</CardTitle>
        <ul className="mt-2 divide-y divide-border">
          <StatusRow label={t('dashboard.status.api')} state={api} />
          <StatusRow label={t('dashboard.status.database')} state={db} />
        </ul>
      </Card>
    </>
  );
}
