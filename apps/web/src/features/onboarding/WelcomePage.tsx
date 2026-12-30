import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { getStoredFont } from '../../lib/font';
import { currentLanguage } from '../../lib/i18n';
import { getStoredTheme } from '../../lib/theme';
import { useUpdateMe } from '../auth/useMe';
import { WelcomeView } from './WelcomeView';

export function WelcomePage() {
  const { t } = useTranslation();
  const update = useUpdateMe();
  const navigate = useNavigate();

  // Skip and finish both keep what this device shows right now.
  function done() {
    update.mutate(
      {
        language: currentLanguage(),
        theme: getStoredTheme(),
        font: getStoredFont(),
        onboarded: true,
      },
      { onSuccess: () => void navigate('/', { replace: true }) },
    );
  }

  return (
    <WelcomeView
      accountStep={false}
      onFinish={done}
      onSkip={done}
      pending={update.isPending}
      error={update.isError ? t('settings.saveError') : undefined}
    />
  );
}
