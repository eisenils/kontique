import { useQueryClient } from '@tanstack/react-query';
import { LogOut } from 'lucide-react';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, Route, Routes } from 'react-router';
import { AppShell } from '../components/layout/AppShell';
import { Button } from '../components/ui/Button';
import { LoginPage } from '../features/auth/LoginPage';
import { RequireAuth } from '../features/auth/RequireAuth';
import { ME_KEY, useLogout } from '../features/auth/useMe';
import { WelcomePage } from '../features/onboarding/WelcomePage';
import { SettingsRoute } from '../features/settings/SettingsRoute';
import { onSessionExpired } from '../lib/api';
import { DashboardPage } from '../pages/DashboardPage';
import { TransactionsPage } from '../pages/TransactionsPage';

function SidebarLogout() {
  const { t } = useTranslation();
  const logout = useLogout();
  return (
    <Button variant="ghost" className="h-11 w-full justify-start" onClick={() => logout.mutate()}>
      <LogOut className="size-5" aria-hidden />
      {t('settings.account.logout')}
    </Button>
  );
}

export function App() {
  const client = useQueryClient();
  useEffect(() => onSessionExpired(() => client.setQueryData(ME_KEY, null)), [client]);

  return (
    <Routes>
      <Route path="login" element={<LoginPage />} />
      <Route element={<RequireAuth />}>
        <Route path="welcome" element={<WelcomePage />} />
        <Route element={<AppShell footer={<SidebarLogout />} />}>
          <Route index element={<DashboardPage />} />
          <Route path="transactions" element={<TransactionsPage />} />
          <Route path="settings" element={<SettingsRoute />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
