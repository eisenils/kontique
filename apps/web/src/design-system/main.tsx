import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import i18n from '../lib/i18n';
import '../index.css';
import { applyFont, initFont } from '../lib/font';
import { applyTheme, initTheme } from '../lib/theme';
import { DesignSystemPage } from './DesignSystemPage';
import { PATTERNS, PatternPage, type PatternName } from './patterns';

const params = new URLSearchParams(location.search);
const pattern = params.get('pattern');

if (pattern && pattern in PATTERNS) {
  // Preview frame: take appearance from the URL so it matches the page that embeds it.
  const theme = params.get('theme');
  applyTheme(theme === 'light' || theme === 'dark' ? theme : 'system');
  applyFont(params.get('font') === 'system' ? 'system' : 'brand');
  const lang = params.get('lang');
  if (lang === 'en' || lang === 'de') void i18n.changeLanguage(lang);
} else {
  initTheme();
  initFont();
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {pattern && pattern in PATTERNS ? (
      <PatternPage name={pattern as PatternName} />
    ) : (
      <DesignSystemPage />
    )}
  </StrictMode>,
);
