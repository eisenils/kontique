import { describe, expect, it } from 'vitest';
import { formatCents, parseAmountToCents } from './money.js';

describe('parseAmountToCents', () => {
  it.each([
    ['50', 'en', 5000],
    ['50.00', 'en', 5000],
    ['1,234.56', 'en', 123456],
    ['1.234,56', 'de', 123456],
    ['1.234,56', 'en', 123456],
    ['-12,5', 'en', -1250],
    ['-12,5', 'de', -1250],
    ['0,99', 'de', 99],
    ['.5', 'en', 50],
    ['1.234', 'de', 123400],
    ['1,234', 'en', 123400],
    ['1.234.567', 'en', 123456700],
    ['€ 7,00', 'de', 700],
    ['+3', 'en', 300],
  ] as const)('parses %s (%s) → %d', (input, language, expected) => {
    expect(parseAmountToCents(input, language)).toBe(expected);
  });

  it.each(['', '  ', 'abc', '1.2345', '--5', '1,23,456,7x', '-'])('rejects %j', (input) => {
    expect(parseAmountToCents(input)).toBeNull();
  });

  it('never produces floating point drift', () => {
    expect(parseAmountToCents('0.1')).toBe(10);
    expect(parseAmountToCents('19.99')).toBe(1999);
    expect(parseAmountToCents('1234567.89')).toBe(123456789);
  });
});

describe('formatCents', () => {
  it('formats euros per language', () => {
    expect(formatCents(123456, { language: 'de' }).replace(/\u00a0/g, ' ')).toBe('1.234,56 €');
    expect(formatCents(-5000, { language: 'en' })).toContain('50.00');
  });
});
