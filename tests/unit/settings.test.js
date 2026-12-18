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
  const input = {
    language: 'both',
    sources: ['TUC_NGU', 'QUOTE', 'QUOTE'],
    theme: 'dark',
    showSearch: false,
    translate: {
      enabled: true,
      targetLang: 'en',
      triggerMode: 'context-menu',
      provider: 'chrome-builtin',
      customEndpoint: ''
    },
    radar: {
      feedUrl: ''
    }
  };
  expect(normalizeSettings(input, 'en')).toEqual({ ...input, sources: ['QUOTE', 'TUC_NGU'] });
});

it('normalizes quick translate preferences and rejects unsafe endpoints', () => {
  const defaults = defaultSettings('en');
  expect(defaults.translate).toEqual({
    enabled: true,
    targetLang: 'vi',
    triggerMode: 'context-menu',
    provider: 'chrome-builtin',
    customEndpoint: ''
  });

  const normalized = normalizeSettings({
    translate: {
      enabled: false,
      targetLang: 'invalid',
      triggerMode: 'selection-icon',
      provider: 'custom-http',
      customEndpoint: 'javascript:alert(1)'
    }
  }, 'vi');
  expect(normalized.translate).toEqual({
    enabled: false,
    targetLang: 'vi',
    triggerMode: 'selection-icon',
    provider: 'custom-http',
    customEndpoint: ''
  });

  const withSafeEndpoint = normalizeSettings({
    translate: {
      provider: 'custom-http',
      customEndpoint: 'https://translate.example.com/api'
    }
  }, 'en');
  expect(withSafeEndpoint.translate.customEndpoint).toBe('https://translate.example.com/api');
});

it('normalizes radar.feedUrl and allows https or localhost while rejecting unsafe URLs', () => {
  expect(normalizeSettings({
    radar: { feedUrl: 'https://aha-mind-agent.example.com/api/ai-radar/feed.json' }
  }, 'en').radar.feedUrl).toBe('https://aha-mind-agent.example.com/api/ai-radar/feed.json');

  expect(normalizeSettings({
    radar: { feedUrl: 'http://localhost:8000/api/ai-radar/feed.json' }
  }, 'en').radar.feedUrl).toBe('http://localhost:8000/api/ai-radar/feed.json');

  expect(normalizeSettings({
    radar: { feedUrl: 'javascript:alert(1)' }
  }, 'en').radar.feedUrl).toBe('');

  expect(normalizeSettings({
    radar: { feedUrl: 'http://insecure.example.com/feed.json' }
  }, 'en').radar.feedUrl).toBe('');
});
