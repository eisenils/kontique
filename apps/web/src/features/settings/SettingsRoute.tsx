import type { ChangePasswordInput } from '@kontique/shared';
import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { api, ApiError } from '../../lib/api';
import { SettingsPage } from '../../pages/SettingsPage';
import { useLogout, useMe, useUpdateMe } from '../auth/useMe';
import { AccountSection } from './AccountSection';

/** Wires the presentational settings screen to the API. */
export function SettingsRoute() {
  const { t } = useTranslation();
  const { data: me } = useMe();
  const update = useUpdateMe();
  const logout = useLogout();
  const password = useMutation({
    mutationFn: (json: ChangePasswordInput) =>
      api<void>('/me/password', { method: 'POST', json }),
  });

  function errorMessage() {
    if (logout.isError) return t('settings.account.logoutFailed');
    if (!password.isError) return undefined;
    const error = password.error;
    if (error instanceof ApiError && error.message === 'wrong_password') {
      return t('settings.account.wrongPassword');
    }
    if (error instanceof ApiError && error.status === 429) return t('auth.tooMany');
    return t('settings.account.failed');
  }

  return (
    <SettingsPage
      onChange={(patch) => update.mutate(patch)}
      error={update.isError ? t('settings.saveError') : undefined}
      account={
        <AccountSection
          email={me?.email}
          onLogout={() => logout.mutate()}
          onChangePassword={(values) =>
            password.mutateAsync(values).then(
              () => true,
              () => false,
            )
          }
          error={errorMessage()}
          success={password.isSuccess ? t('settings.account.changed') : undefined}
        />
      }
    />
  );
}
