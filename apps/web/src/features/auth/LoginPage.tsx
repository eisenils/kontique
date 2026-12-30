import { useTranslation } from 'react-i18next';
import { Navigate, useLocation } from 'react-router';
import { ApiError } from '../../lib/api';
import { LoginView } from './LoginView';
import { useLogin, useMe } from './useMe';

const ERROR_KEYS: Record<number, string> = { 401: 'auth.invalid', 429: 'auth.tooMany' };

export function LoginPage() {
  const { t } = useTranslation();
  const { data: me } = useMe();
  const login = useLogin();
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/';

  if (me) return <Navigate to={from} replace />;

  const status = login.error instanceof ApiError ? login.error.status : 0;
  return (
    <LoginView
      onSubmit={(values) => login.mutate(values)}
      pending={login.isPending}
      error={login.isError ? t(ERROR_KEYS[status] ?? 'auth.failed') : undefined}
    />
  );
}
