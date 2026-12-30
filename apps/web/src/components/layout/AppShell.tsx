import { ArrowLeftRight, LayoutDashboard, Settings, type LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { NavLink, Outlet } from 'react-router';
import { cn } from '../../lib/cn';
import { Logo } from '../ui/Logo';
import type { ReactNode } from 'react';

const NAV: { to: string; key: string; icon: LucideIcon; end?: boolean }[] = [
  { to: '/', key: 'nav.dashboard', icon: LayoutDashboard, end: true },
  { to: '/transactions', key: 'nav.transactions', icon: ArrowLeftRight },
  { to: '/settings', key: 'nav.settings', icon: Settings },
];

export function AppShell({ footer }: { footer?: ReactNode }) {
  const { t } = useTranslation();

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[17rem_1fr]">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-border bg-surface px-4 py-6 lg:flex">
        <Logo className="mb-8 px-3" tagline={t('app.tagline')} />
        <nav aria-label={t('nav.main')} className="flex flex-col gap-1">
          {NAV.map(({ to, key, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'flex h-11 items-center gap-3 rounded-control px-3 font-semibold transition-colors',
                  isActive
                    ? 'bg-primary-soft text-primary'
                    : 'text-muted hover:bg-surface-2 hover:text-text',
                )
              }
            >
              <Icon className="size-5" aria-hidden />
              {t(key)}
            </NavLink>
          ))}
        </nav>
        {footer ? <div className="mt-auto">{footer}</div> : null}
      </aside>

      <main className="mx-auto w-full max-w-5xl px-4 pb-28 pt-6 sm:px-8 sm:pt-10 lg:pb-12">
        <Outlet />
      </main>

      {/* Mobile bottom navigation */}
      <nav
        aria-label={t('nav.main')}
        className="fixed inset-x-0 bottom-0 z-10 border-t border-border bg-surface/90 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
      >
        <ul className="mx-auto grid max-w-md grid-cols-3">
          {NAV.map(({ to, key, icon: Icon, end }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={end}
                className={({ isActive }) =>
                  cn(
                    'flex h-16 flex-col items-center justify-center gap-1 text-xs font-semibold',
                    isActive ? 'text-primary' : 'text-muted',
                  )
                }
              >
                <Icon className="size-6" aria-hidden />
                {t(key)}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
