import { Eye, EyeOff } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { BrandMark, Logo } from '../../components/ui/Logo';
import { Button } from '../../components/ui/Button';
import { Field } from '../../components/ui/Field';
import { Input } from '../../components/ui/Input';

export interface LoginViewProps {
  onSubmit?: (values: { email: string; password: string }) => void;
  pending?: boolean;
  /** Already translated message; shown above the button. */
  error?: string;
}

/**
 * Presentational login screen (step 1 wires it to the API).
 * Mobile: one calm column. Desktop (lg): brand panel on the left, form on the right.
 */
export function LoginView({ onSubmit, pending, error }: LoginViewProps) {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [reveal, setReveal] = useState(false);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    onSubmit?.({ email: email.trim(), password });
  }

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-primary p-12 text-on-primary lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -top-24 -right-24 size-96 rounded-full bg-on-primary/10" />
        <div className="pointer-events-none absolute right-24 -bottom-40 size-[28rem] rounded-full bg-on-primary/8" />
        <div className="relative flex items-center gap-3">
          <BrandMark className="bg-on-primary text-primary" />
          <span className="text-lg font-extrabold tracking-tight">Kontique</span>
        </div>
        <div className="relative">
          <p className="max-w-md text-5xl leading-[1.05] font-extrabold tracking-tight">
            {t('app.tagline')}
          </p>
          <p className="mt-5 max-w-sm text-lg text-on-primary/80">{t('auth.panelText')}</p>
        </div>
        <div className="relative h-6" />
      </aside>

      <main className="flex min-h-dvh flex-col justify-center px-6 py-10 pb-[max(2.5rem,env(safe-area-inset-bottom))] sm:px-12">
        <div className="mx-auto w-full max-w-sm">
          <Logo className="mb-12 lg:hidden" />
          <h1 className="text-3xl font-extrabold tracking-tight">{t('auth.welcomeBack')}</h1>
          <p className="mt-2 text-muted">{t('auth.subtitle')}</p>

          <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-5" noValidate>
            <Field label={t('auth.email')}>
              {(props) => (
                <Input
                  {...props}
                  type="email"
                  inputMode="email"
                  name="email"
                  autoComplete="username"
                  autoCapitalize="none"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              )}
            </Field>
            <Field label={t('auth.password')}>
              {(props) => (
                <div className="relative">
                  <Input
                    {...props}
                    type={reveal ? 'text' : 'password'}
                    name="password"
                    autoComplete="current-password"
                    className="pr-12"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setReveal((value) => !value)}
                    aria-label={reveal ? t('auth.hidePassword') : t('auth.showPassword')}
                    className="absolute top-1/2 right-0.5 grid size-11 -translate-y-1/2 place-items-center rounded-control text-muted hover:text-text"
                  >
                    {reveal ? (
                      <EyeOff className="size-5" aria-hidden />
                    ) : (
                      <Eye className="size-5" aria-hidden />
                    )}
                  </button>
                </div>
              )}
            </Field>

            {error ? (
              <p
                role="alert"
                className="rounded-control bg-negative/10 px-4 py-3 text-sm font-medium text-negative"
              >
                {error}
              </p>
            ) : null}

            <Button type="submit" size="lg" disabled={pending} className="mt-1 w-full">
              {t('auth.signIn')}
            </Button>
          </form>

          <p className="mt-8 text-center text-sm text-muted">{t('auth.noAccount')}</p>
        </div>
      </main>
    </div>
  );
}
