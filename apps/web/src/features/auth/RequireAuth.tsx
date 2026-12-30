import { Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Navigate, Outlet, useLocation } from 'react-router';
import { Button } from '../../components/ui/Button';
import { useMe } from './useMe';

/** Route guard: signed out goes to /login, a new user sees /welcome once. */
export function RequireAuth() {
  const { t } = useTranslation();
  const { data: me, isPending, isError, refetch } = useMe();
  const { pathname } = useLocation();

  if (isPending) {
    return (
      <div className="grid min-h-dvh place-items-center" role="status">
        <Loader2 className="size-6 animate-spin text-muted" aria-hidden />
        <span className="sr-only">{t('common.loading')}</span>
      </div>
    );
  }
  if (isError && !me) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
        <p role="alert">{t('common.loadError')}</p>
        <Button size="lg" onClick={() => void refetch()}>
          {t('common.retry')}
        </Button>
      </div>
    );
  }
  if (!me) return <Navigate to="/login" replace state={{ from: pathname }} />;
  if (!me.onboardedAt && pathname !== '/welcome') return <Navigate to="/welcome" replace />;
  if (me.onboardedAt && pathname === '/welcome') return <Navigate to="/" replace />;
  return <Outlet />;
}
