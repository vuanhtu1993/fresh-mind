import { afterEach, expect, it, vi } from 'vitest';
import {
  createTranslatorService,
  inferSourceLanguage,
  isSafeEndpoint,
  MAX_TRANSLATE_CHARS
} from '../../extension/lib/translator.js';

afterEach(() => {
  delete globalThis.Translator;
  delete globalThis.LanguageDetector;
});

it('rejects empty text and text exceeding 1000 characters', async () => {
  const service = createTranslatorService();
  await expect(service.translate({ text: '   ', targetLang: 'vi' })).rejects.toThrow(/empty/i);
  await expect(service.translate({ text: 'a'.repeat(MAX_TRANSLATE_CHARS + 1), targetLang: 'vi' })).rejects.toThrow(/1000/);
});

it('caches identical translation requests in memory without calling provider twice', async () => {
  const mockProvider = vi.fn(async ({ text }) => ({ translatedText: `vi:${text}`, detectedSourceLang: 'en' }));
  const service = createTranslatorService({ providers: { 'chrome-builtin': mockProvider }, maxCacheSize: 2 });

  const first = await service.translate({ text: 'Stillness', sourceLang: 'en', targetLang: 'vi', provider: 'chrome-builtin' });
  const second = await service.translate({ text: 'Stillness', sourceLang: 'en', targetLang: 'vi', provider: 'chrome-builtin' });
  expect(first).toEqual({ translatedText: 'vi:Stillness', detectedSourceLang: 'en', cached: false });
  expect(second).toEqual({ translatedText: 'vi:Stillness', detectedSourceLang: 'en', cached: true });
  expect(mockProvider).toHaveBeenCalledTimes(1);
});

it('evicts the oldest cache entry when exceeding maxCacheSize', async () => {
  const mockProvider = vi.fn(async ({ text }) => ({ translatedText: text.toUpperCase() }));
  const service = createTranslatorService({ providers: { 'chrome-builtin': mockProvider }, maxCacheSize: 2 });

  await service.translate({ text: 'one', targetLang: 'vi', provider: 'chrome-builtin' });
  await service.translate({ text: 'two', targetLang: 'vi', provider: 'chrome-builtin' });
  await service.translate({ text: 'three', targetLang: 'vi', provider: 'chrome-builtin' });
  await service.translate({ text: 'one', targetLang: 'vi', provider: 'chrome-builtin' });
  expect(mockProvider).toHaveBeenCalledTimes(4);
});

it('throws BUILTIN_UNAVAILABLE when Chrome built-in Translator API is absent', async () => {
  const service = createTranslatorService();
  await expect(service.translate({ text: 'Hello', targetLang: 'vi', provider: 'chrome-builtin' }))
    .rejects.toMatchObject({ code: 'BUILTIN_UNAVAILABLE' });
});

it('uses Chrome built-in Translator API when available and pools instances across translations', async () => {
  const destroy = vi.fn();
  const detectCreate = vi.fn();
  globalThis.LanguageDetector = { create: detectCreate };
  globalThis.Translator = {
    availability: vi.fn(async () => 'available'),
    create: vi.fn(async () => ({
      translate: async value => `vi:${value}`,
      destroy
    }))
  };
  const service = createTranslatorService();
  const res1 = await service.translate({ text: 'Calm', targetLang: 'vi', provider: 'chrome-builtin' });
  const res2 = await service.translate({ text: 'Offers', targetLang: 'vi', provider: 'chrome-builtin' });

  expect(res1).toEqual({ translatedText: 'vi:Calm', detectedSourceLang: 'en', cached: false });
  expect(res2).toEqual({ translatedText: 'vi:Offers', detectedSourceLang: 'en', cached: false });
  expect(globalThis.Translator.create).toHaveBeenCalledTimes(1);
  expect(detectCreate).not.toHaveBeenCalled();
  expect(destroy).not.toHaveBeenCalled();

  await service.dispose();
  expect(destroy).toHaveBeenCalledTimes(1);
});

it('infers source language from script and retries pool creation after failure', async () => {
  expect(inferSourceLanguage('Hello world', 'vi')).toBe('en');
  expect(inferSourceLanguage('Xin chào', 'en')).toBe('vi');
  expect(inferSourceLanguage('Xin chào', 'vi')).toBeNull();
  expect(inferSourceLanguage('12345', 'vi')).toBeNull();

  let attempts = 0;
  globalThis.Translator = {
    availability: vi.fn(async () => 'available'),
    create: vi.fn(async () => {
      attempts += 1;
      if (attempts === 1) {
        throw new Error('Transient create failure');
      }
      return { translate: async value => `vi:${value}` };
    })
  };

  const service = createTranslatorService();
  await expect(service.translate({ text: 'Calm', targetLang: 'vi', provider: 'chrome-builtin' }))
    .rejects.toThrow('Transient create failure');

  const retryRes = await service.translate({ text: 'Calm', targetLang: 'vi', provider: 'chrome-builtin' });
  expect(retryRes).toEqual({ translatedText: 'vi:Calm', detectedSourceLang: 'en', cached: false });
  expect(globalThis.Translator.create).toHaveBeenCalledTimes(2);
});

it('deduplicates concurrent identical translate calls via in-flight map', async () => {
  let resolveTranslate;
  const mockProvider = vi.fn(() => new Promise(resolve => {
    resolveTranslate = () => resolve({ translatedText: 'Bình tĩnh', detectedSourceLang: 'en' });
  }));
  const service = createTranslatorService({ providers: { 'chrome-builtin': mockProvider } });

  const p1 = service.translate({ text: 'Calm', sourceLang: 'en', targetLang: 'vi', provider: 'chrome-builtin' });
  const p2 = service.translate({ text: 'Calm', sourceLang: 'en', targetLang: 'vi', provider: 'chrome-builtin' });

  expect(mockProvider).toHaveBeenCalledTimes(1);
  resolveTranslate();

  const [r1, r2] = await Promise.all([p1, p2]);
  expect(r1).toEqual({ translatedText: 'Bình tĩnh', detectedSourceLang: 'en', cached: false });
  expect(r2).toEqual({ translatedText: 'Bình tĩnh', detectedSourceLang: 'en', cached: false });
});

it('prewarms built-in translator pool with or without text', async () => {
  const destroy = vi.fn();
  const translateSpy = vi.fn(async value => `vi:${value}`);
  globalThis.Translator = {
    availability: vi.fn(async () => 'available'),
    create: vi.fn(async () => ({ translate: translateSpy, destroy }))
  };

  const service = createTranslatorService();
  await service.prewarm({ targetLang: 'vi' });
  expect(globalThis.Translator.create).toHaveBeenCalledTimes(1);
  expect(translateSpy).not.toHaveBeenCalled();

  await service.prewarm({ text: 'Stillness', targetLang: 'vi' });
  expect(globalThis.Translator.create).toHaveBeenCalledTimes(1);
  expect(translateSpy).toHaveBeenCalledWith('Stillness');

  await service.dispose();
  expect(destroy).toHaveBeenCalledTimes(1);
});

it('validates safe endpoints and translates via custom-http provider', async () => {
  expect(isSafeEndpoint('https://translate.example.com/api')).toBe(true);
  expect(isSafeEndpoint('http://localhost:8080/translate')).toBe(true);
  expect(isSafeEndpoint('http://127.0.0.1:5000/translate')).toBe(true);
  expect(isSafeEndpoint('javascript:alert(1)')).toBe(false);
  expect(isSafeEndpoint('http://example.com/api')).toBe(false);

  const fetchMock = vi.fn(async () => ({
    ok: true,
    json: async () => ({ translatedText: 'Bình tĩnh', detectedSourceLang: 'en' })
  }));
  const service = createTranslatorService({ fetchImpl: fetchMock });

  await expect(service.translate({
    text: 'Calm',
    targetLang: 'vi',
    provider: 'custom-http',
    endpoint: 'http://insecure.example.com'
  })).rejects.toMatchObject({ code: 'INVALID_ENDPOINT' });

  const result = await service.translate({
    text: 'Calm',
    targetLang: 'vi',
    provider: 'custom-http',
    endpoint: 'https://translate.example.com/api'
  });
  expect(result).toEqual({ translatedText: 'Bình tĩnh', detectedSourceLang: 'en', cached: false });
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

