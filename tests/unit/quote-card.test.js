import { expect, it } from 'vitest';
import { formatSecondaryQuote, normalizeRenderedSignals } from '../../src/newtab/components/QuoteCard.jsx';

it('falls back to default reflection when signals list is empty', () => {
  const fallback = { text: 'Fallback', source: 'FreshMind' };
  expect(normalizeRenderedSignals([], fallback)).toEqual([fallback]);
});

it('formats secondary parallel signal cleanly without extra attribution when missing', () => {
  expect(formatSecondaryQuote({ text: 'Hello', author: 'Seneca', source: 'Letters' })).toBe('“Hello” — Seneca');
  expect(formatSecondaryQuote({ text: 'Xin chào', author: null, source: 'Tục ngữ' })).toBe('“Xin chào” — Tục ngữ');
});

