import { expect, it } from 'vitest';
import { defaultSettings, normalizeSettings, SOURCES } from '../../extension/lib/settings.js';

it('defaults content to the supported browser language', () => {
  expect(defaultSettings('vi-VN').language).toBe('vi');
  expect(defaultSettings('fr').language).toBe('en');
});

it('normalizes malformed settings and prevents an empty filter', () => {
  expect(normalizeSettings(undefined, 'en')).toEqual(defaultSettings('en'));
  expect(normalizeSettings({ language: 'fr', sources: [], theme: 'pink', showSearch: 0 }, 'vi')).toEqual(defaultSettings('vi'));
  expect(normalizeSettings({ sources: ['invalid'] }, 'vi').sources).toEqual([...SOURCES]);
});

it('preserves valid values and canonicalizes the source order', () => {
  const input = { language: 'both', sources: ['TUC_NGU', 'QUOTE', 'QUOTE'], theme: 'dark', showSearch: false };
  expect(normalizeSettings(input, 'en')).toEqual({ ...input, sources: ['QUOTE', 'TUC_NGU'] });
});
