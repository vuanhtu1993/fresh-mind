export const MAX_TRANSLATE_CHARS = 1000;

/**
 * Validates that a custom translation endpoint uses HTTPS or localhost HTTP.
 */
export function isSafeEndpoint(rawUrl) {
  if (typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') return true;
    return (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    );
  } catch {
    return false;
  }
}

function createCodedError(code, message) {
  const error = new Error(message);
  error.code = code;
  return error;
}

function resolveFallbackSource(sourceLang, targetLang) {
  if (sourceLang && sourceLang !== 'auto') return sourceLang;
  return targetLang === 'vi' ? 'en' : 'vi';
}

function createBuiltinProvider() {
  return async ({ text, sourceLang, targetLang }) => {
    const TranslatorApi = globalThis.Translator;
    if (!TranslatorApi || typeof TranslatorApi.create !== 'function') {
      throw createCodedError('BUILTIN_UNAVAILABLE', 'Chrome built-in Translator API is unavailable.');
    }

    let resolvedSource = resolveFallbackSource(sourceLang, targetLang);
    if ((!sourceLang || sourceLang === 'auto') && typeof globalThis.LanguageDetector?.create === 'function') {
      try {
        const detector = await globalThis.LanguageDetector.create();
        const results = await detector.detect(text);
        if (Array.isArray(results) && results[0]?.detectedLanguage) {
          resolvedSource = results[0].detectedLanguage;
        }
        detector.destroy?.();
      } catch {
        // Keep inferred fallback source language when detector is unavailable.
      }
    }

    if (typeof TranslatorApi.availability === 'function') {
      const state = await TranslatorApi.availability({
        sourceLanguage: resolvedSource,
        targetLanguage: targetLang
      });
      if (state === 'unavailable') {
        throw createCodedError('BUILTIN_UNAVAILABLE', 'Chrome built-in translation pair is unavailable.');
      }
    }

    const instance = await TranslatorApi.create({
      sourceLanguage: resolvedSource,
      targetLanguage: targetLang
    });
    try {
      const translatedText = await instance.translate(text);
      return {
        translatedText: String(translatedText ?? '').trim(),
        detectedSourceLang: resolvedSource
      };
    } finally {
      instance.destroy?.();
    }
  };
}

function createHttpProvider(fetchImpl) {
  return async ({ text, sourceLang, targetLang, endpoint }) => {
    if (!isSafeEndpoint(endpoint)) {
      throw createCodedError('INVALID_ENDPOINT', 'Translation endpoint must use HTTPS or localhost.');
    }
    if (typeof fetchImpl !== 'function') {
      throw createCodedError('NETWORK_UNAVAILABLE', 'Fetch API is unavailable.');
    }

    const response = await fetchImpl(endpoint.trim(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ q: text, source: sourceLang || 'auto', target: targetLang }),
      signal: typeof AbortSignal?.timeout === 'function' ? AbortSignal.timeout(8000) : undefined
    });
    if (!response.ok) {
      throw createCodedError('HTTP_ERROR', `Translation request failed with status ${response.status}.`);
    }

    const payload = await response.json();
    const translatedText = payload?.translatedText ?? payload?.translation ?? payload?.data?.translatedText;
    if (typeof translatedText !== 'string' || !translatedText.trim()) {
      throw createCodedError('INVALID_RESPONSE', 'Translation response did not include translatedText.');
    }

    return {
      translatedText: translatedText.trim(),
      detectedSourceLang: payload?.detectedSourceLang ?? payload?.detectedLanguage?.language ?? sourceLang
    };
  };
}

/**
 * Creates a pluggable translation service with an in-memory LRU cache.
 */
export function createTranslatorService({
  providers = {},
  maxCacheSize = 100,
  fetchImpl = globalThis.fetch
} = {}) {
  const cache = new Map();
  const registry = {
    'chrome-builtin': createBuiltinProvider(),
    'custom-http': createHttpProvider(fetchImpl),
    ...providers
  };

  async function translate({
    text: rawText,
    sourceLang = 'auto',
    targetLang = 'vi',
    provider = 'chrome-builtin',
    endpoint = ''
  }) {
    const text = typeof rawText === 'string' ? rawText.trim() : '';
    if (!text) {
      throw createCodedError('EMPTY_TEXT', 'Cannot translate empty text.');
    }
    if ([...text].length > MAX_TRANSLATE_CHARS) {
      throw createCodedError('TOO_LONG', `Text exceeds ${MAX_TRANSLATE_CHARS} characters.`);
    }

    const handler = registry[provider];
    if (typeof handler !== 'function') {
      throw createCodedError('UNKNOWN_PROVIDER', `Unknown translation provider: ${provider}`);
    }

    const cacheKey = `${provider}|${endpoint}|${sourceLang}|${targetLang}|${text}`;
    if (cache.has(cacheKey)) {
      const hit = cache.get(cacheKey);
      cache.delete(cacheKey);
      cache.set(cacheKey, hit);
      return { ...hit, cached: true };
    }

    const result = await handler({ text, sourceLang, targetLang, endpoint });
    const entry = {
      translatedText: String(result?.translatedText ?? '').trim(),
      detectedSourceLang: result?.detectedSourceLang ?? sourceLang
    };

    if (maxCacheSize > 0) {
      cache.set(cacheKey, entry);
      if (cache.size > maxCacheSize) {
        const oldestKey = cache.keys().next().value;
        cache.delete(oldestKey);
      }
    }

    return { ...entry, cached: false };
  }

  function clearCache() {
    cache.clear();
  }

  return { translate, clearCache };
}

