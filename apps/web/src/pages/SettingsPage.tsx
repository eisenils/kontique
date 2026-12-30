import {
  FONTS,
  LANGUAGES,
  THEMES,
  type Font,
  type Language,
  type Theme,
  type UpdateMeInput,
} from '@kontique/shared';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '../components/ui/Card';
import { PageHeader } from '../components/ui/PageHeader';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { getStoredFont, setFont } from '../lib/font';
import { currentLanguage, setLanguage } from '../lib/i18n';
import { getStoredTheme, setTheme } from '../lib/theme';

const LANGUAGE_NAMES: Record<Language, string> = { en: 'English', de: 'Deutsch' };

function Row({ title, hint, children }: { title: string; hint: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 py-5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h2 className="font-bold">{title}</h2>
        <p className="text-sm text-muted">{hint}</p>
      </div>
      {children}
    </div>
  );
}

export function SettingsPage({
  onChange,
  error,
  account,
}: {
  /** Saves a preference to the account; the device is updated either way. */
  onChange?: (patch: Pick<UpdateMeInput, 'language' | 'theme' | 'font'>) => void;
  error?: string;
  account?: ReactNode;
}) {
  const { t } = useTranslation();
  const [theme, setThemeState] = useState<Theme>(getStoredTheme);
  const [font, setFontState] = useState<Font>(getStoredFont);
  const language = currentLanguage();

  return (
    <>
      <PageHeader title={t('settings.title')} subtitle={t('settings.subtitle')} />
      {error ? (
        <p role="alert" className="mb-4 text-sm font-medium text-negative">
          {error}
        </p>
      ) : null}
      <Card className="divide-y divide-border">
        <Row title={t('settings.language')} hint={t('settings.languageHint')}>
          <SegmentedControl
            label={t('settings.language')}
            value={language}
            options={LANGUAGES.map((value) => ({ value, label: LANGUAGE_NAMES[value] }))}
            onChange={(value) => {
              void setLanguage(value);
              onChange?.({ language: value });
            }}
          />
        </Row>
        <Row title={t('settings.theme')} hint={t('settings.themeHint')}>
          <SegmentedControl
            label={t('settings.theme')}
            value={theme}
            options={THEMES.map((value) => ({ value, label: t(`settings.themes.${value}`) }))}
            onChange={(value) => {
              setTheme(value);
              setThemeState(value);
              onChange?.({ theme: value });
            }}
          />
        </Row>
        <Row title={t('settings.font')} hint={t('settings.fontHint')}>
          <SegmentedControl
            label={t('settings.font')}
            value={font}
            options={FONTS.map((value) => ({ value, label: t(`settings.fonts.${value}`) }))}
            onChange={(value) => {
              setFont(value);
              setFontState(value);
              onChange?.({ font: value });
            }}
          />
        </Row>
      </Card>
      {account}
    </>
  );
}
