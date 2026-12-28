import type { Language } from './constants.js';
import { DEFAULT_CURRENCY } from './constants.js';

/**
 * Money rules (see docs/ARCHITECTURE.md):
 *  - Amounts are stored and transported as integer cents. Never floats.
 *  - Sign carries direction: expenses and outgoing transfer legs are negative.
 */

const INTL_LOCALE: Record<Language, string> = { en: 'en-IE', de: 'de-DE' };

export function formatCents(
  cents: number,
  opts: { language?: Language; currency?: string; signDisplay?: 'auto' | 'always' | 'never' } = {},
): string {
  const { language = 'en', currency = DEFAULT_CURRENCY, signDisplay = 'auto' } = opts;
  return new Intl.NumberFormat(INTL_LOCALE[language], {
    style: 'currency',
    currency,
    signDisplay,
  }).format(cents / 100);
}

/**
 * Parses user/CSV input such as "50", "50.00", "1.234,56", "1,234.56", "-12,5" into cents.
 * Returns null when the input is not a valid amount (more than two decimals, garbage, empty).
 *
 * A lone separator followed by exactly three digits ("1.234") is ambiguous; `language`
 * decides: 'de' reads "." as thousands separator, 'en' reads "," as thousands separator.
 */
export function parseAmountToCents(input: string, language: Language = 'en'): number | null {
  let s = input.replace(/[\s\u00a0'€$£]/g, '');
  if (s === '') return null;

  let sign = 1;
  if (s.startsWith('-')) {
    sign = -1;
    s = s.slice(1);
  } else if (s.startsWith('+')) {
    s = s.slice(1);
  }
  if (!/^[\d.,]+$/.test(s) || !/\d/.test(s)) return null;

  const lastComma = s.lastIndexOf(',');
  const lastDot = s.lastIndexOf('.');
  let decimalIndex = -1;

  if (lastComma !== -1 && lastDot !== -1) {
    decimalIndex = Math.max(lastComma, lastDot);
  } else if (lastComma !== -1 || lastDot !== -1) {
    const sep = lastComma !== -1 ? ',' : '.';
    const idx = Math.max(lastComma, lastDot);
    const occurrences = s.split(sep).length - 1;
    const digitsAfter = s.length - idx - 1;
    const languageDecimal = language === 'de' ? ',' : '.';

    if (occurrences > 1) decimalIndex = -1;
    else if (digitsAfter !== 3) decimalIndex = idx;
    else decimalIndex = sep === languageDecimal ? idx : -1;
  }

  const intPart = (decimalIndex === -1 ? s : s.slice(0, decimalIndex)).replace(/[.,]/g, '');
  const fracPart = decimalIndex === -1 ? '' : s.slice(decimalIndex + 1);
  if (!/^\d*$/.test(fracPart) || fracPart.length > 2) return null;

  const cents = Number(intPart || '0') * 100 + Number(fracPart.padEnd(2, '0'));
  if (!Number.isSafeInteger(cents)) return null;
  return sign * cents;
}
