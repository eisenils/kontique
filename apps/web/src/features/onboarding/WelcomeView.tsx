import { FONTS, LANGUAGES, THEMES, type Font, type Language, type Theme } from '@kontique/shared';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../../components/ui/Button';
import { Field } from '../../components/ui/Field';
import { Input } from '../../components/ui/Input';
import { Logo } from '../../components/ui/Logo';
import { SegmentedControl } from '../../components/ui/SegmentedControl';
import { cn } from '../../lib/cn';
import { getStoredFont, setFont } from '../../lib/font';
import { currentLanguage, setLanguage } from '../../lib/i18n';
import { getStoredTheme, setTheme } from '../../lib/theme';

const TOTAL_STEPS = 2;
const LANGUAGE_NAMES: Record<Language, string> = { en: 'English', de: 'Deutsch' };

/**
 * First-run flow shown once after the first sign-in: (1) preferences, (2) first account.
 * Presentational. `accountStep={false}` hides step 2 until the accounts API exists (roadmap step 3).
 */
export function WelcomeView({
  initialStep = 1,
  accountStep = true,
  onFinish,
  onSkip,
  pending,
  error,
}: {
  initialStep?: 1 | 2;
  accountStep?: boolean;
  onFinish?: (account: { name: string; openingBalance: string }) => void;
  onSkip?: () => void;
  pending?: boolean;
  /** Already translated message. */
  error?: string;
}) {
  const { t } = useTranslation();
  const [step, setStep] = useState<1 | 2>(initialStep);
  const [theme, setThemeState] = useState<Theme>(getStoredTheme);
  const [font, setFontState] = useState<Font>(getStoredFont);
  const [name, setName] = useState('');
  const [balance, setBalance] = useState('');
  const language = currentLanguage();
  const goesToAccount = accountStep && step === 1;

  return (
    <div className="flex min-h-dvh flex-col px-6 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:items-center sm:justify-center sm:py-12">
      <div className="w-full sm:max-w-md">
        <Logo className="mb-8" />
        {accountStep ? (
          <div className="mb-6">
            <div className="mb-2 flex gap-2" aria-hidden>
              {Array.from({ length: TOTAL_STEPS }, (_, index) => (
                <span
                  key={index}
                  className={cn(
                    'h-1.5 flex-1 rounded-full',
                    index < step ? 'bg-primary' : 'bg-surface-2',
                  )}
                />
              ))}
            </div>
            <p className="text-sm font-semibold text-muted">
              {t('welcome.stepOf', { current: step, total: TOTAL_STEPS })}
            </p>
          </div>
        ) : null}

        <div className="sm:rounded-card sm:border sm:border-border sm:bg-surface sm:p-8 sm:shadow-card">
          {step === 1 ? (
            <>
              <h1 className="text-2xl font-extrabold tracking-tight">{t('welcome.title1')}</h1>
              <p className="mt-2 text-muted">{t('welcome.text1')}</p>
              <div className="mt-6 flex flex-col gap-5">
                <div className="flex flex-col gap-2">
                  <span className="text-sm font-semibold">{t('settings.language')}</span>
                  <SegmentedControl
                    label={t('settings.language')}
                    value={language}
                    options={LANGUAGES.map((value) => ({ value, label: LANGUAGE_NAMES[value] }))}
                    onChange={(value) => void setLanguage(value)}
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <span className="text-sm font-semibold">{t('settings.theme')}</span>
                  <SegmentedControl
                    label={t('settings.theme')}
                    value={theme}
                    options={THEMES.map((value) => ({
                      value,
                      label: t(`settings.themes.${value}`),
                    }))}
                    onChange={(value) => {
                      setTheme(value);
                      setThemeState(value);
                    }}
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <span className="text-sm font-semibold">{t('settings.font')}</span>
                  <SegmentedControl
                    label={t('settings.font')}
                    value={font}
                    options={FONTS.map((value) => ({ value, label: t(`settings.fonts.${value}`) }))}
                    onChange={(value) => {
                      setFont(value);
                      setFontState(value);
                    }}
                  />
                </div>
              </div>
            </>
          ) : (
            <>
              <h1 className="text-2xl font-extrabold tracking-tight">{t('welcome.title2')}</h1>
              <p className="mt-2 text-muted">{t('welcome.text2')}</p>
              <div className="mt-6 flex flex-col gap-5">
                <Field label={t('welcome.accountName')}>
                  {(props) => (
                    <Input
                      {...props}
                      value={name}
                      placeholder={t('welcome.accountNamePlaceholder')}
                      onChange={(event) => setName(event.target.value)}
                    />
                  )}
                </Field>
                <Field label={t('welcome.openingBalance')}>
                  {(props) => (
                    <Input
                      {...props}
                      inputMode="decimal"
                      value={balance}
                      placeholder={language === 'de' ? '0,00' : '0.00'}
                      onChange={(event) => setBalance(event.target.value)}
                    />
                  )}
                </Field>
                <Field label={t('welcome.currency')}>
                  {(props) => <Input {...props} value="EUR · Euro" disabled readOnly />}
                </Field>
              </div>
            </>
          )}
        </div>

        {error ? (
          <p role="alert" className="mt-4 text-sm font-medium text-negative">
            {error}
          </p>
        ) : null}

        <div className="mt-8 flex gap-3">
          {step === 2 ? (
            <Button variant="secondary" size="lg" onClick={() => setStep(1)}>
              {t('welcome.back')}
            </Button>
          ) : null}
          <Button
            size="lg"
            className="flex-1"
            disabled={pending}
            onClick={() =>
              goesToAccount ? setStep(2) : onFinish?.({ name, openingBalance: balance })
            }
          >
            {goesToAccount ? t('welcome.next') : t('welcome.finish')}
          </Button>
        </div>
        {onSkip ? (
          <Button
            variant="ghost"
            size="lg"
            className="mt-2 w-full"
            disabled={pending}
            onClick={onSkip}
          >
            {t('welcome.skip')}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
