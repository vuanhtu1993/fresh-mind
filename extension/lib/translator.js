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

const VIETNAMESE_DIACRITICS_RE = /[\u00C0-\u00C3\u00C8-\u00CA\u00CC-\u00CD\u00D2-\u00D5\u00D9-\u00DA\u00DD\u00E0-\u00E3\u00E8-\u00EA\u00EC-\u00ED\u00F2-\u00F5\u00F9-\u00FA\u00FD\u0102\u0103\u0110\u0111\u0128\u0129\u0168\u0169\u01A0\u01A1\u01AF\u01B0\u1EA0-\u1EF9]/;
const ASCII_LETTERS_RE = /[A-Za-z]/;

/**
 * Infers source language from character script/diacritics before invoking LanguageDetector.
 */
export function inferSourceLanguage(text, targetLang) {
  if (typeof text !== 'string') return null;
  const hasViDiacritics = VIETNAMESE_DIACRITICS_RE.test(text);
  if (targetLang === 'vi' && ASCII_LETTERS_RE.test(text) && !hasViDiacritics) {
    return 'en';
  }
  if (targetLang === 'en' && hasViDiacritics) {
    return 'vi';
  }
  return null;
}

function resolveFallbackSource(sourceLang, targetLang) {
  if (sourceLang && sourceLang !== 'auto') return sourceLang;
  return targetLang === 'vi' ? 'en' : 'vi';
}

async function getOrCreateTranslator(pool, sourceLanguage, targetLanguage) {
  const TranslatorApi = globalThis.Translator;
  if (!TranslatorApi || typeof TranslatorApi.create !== 'function') {
    throw createCodedError('BUILTIN_UNAVAILABLE', 'Chrome built-in Translator API is unavailable.');
  }

  const pairKey = `${sourceLanguage}->${targetLanguage}`;
  if (pool.has(pairKey)) {
    return pool.get(pairKey);
  }

  const createPromise = (async () => {
    if (typeof TranslatorApi.availability === 'function') {
      const state = await TranslatorApi.availability({
        sourceLanguage,
        targetLanguage
      });
      if (state === 'unavailable') {
        throw createCodedError('BUILTIN_UNAVAILABLE', 'Chrome built-in translation pair is unavailable.');
      }
    }
    return TranslatorApi.create({
      sourceLanguage,
      targetLanguage
    });
  })();

  pool.set(pairKey, createPromise);
  try {
    return await createPromise;
  } catch (error) {
    if (pool.get(pairKey) === createPromise) {
      pool.delete(pairKey);
    }
    throw error;
  }
}

function createBuiltinProvider(pool) {
  return async ({ text, sourceLang, targetLang }) => {
    let resolvedSource;
    if (sourceLang && sourceLang !== 'auto') {
      resolvedSource = sourceLang;
    } else {
      const inferred = inferSourceLanguage(text, targetLang);
      if (inferred) {
        resolvedSource = inferred;
      } else {
        resolvedSource = resolveFallbackSource(sourceLang, targetLang);
        if (typeof globalThis.LanguageDetector?.create === 'function') {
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
      }
    }

    const instance = await getOrCreateTranslator(pool, resolvedSource, targetLang);
    const translatedText = await instance.translate(text);
    return {
      translatedText: String(translatedText ?? '').trim(),
      detectedSourceLang: resolvedSource
    };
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
  const pool = new Map();
  const inFlight = new Map();
  const registry = {
    'chrome-builtin': createBuiltinProvider(pool),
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

    if (inFlight.has(cacheKey)) {
      return inFlight.get(cacheKey);
    }

    const promise = (async () => {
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
    })().finally(() => {
      if (inFlight.get(cacheKey) === promise) {
        inFlight.delete(cacheKey);
      }
    });

    inFlight.set(cacheKey, promise);
    return promise;
  }

  async function prewarm({ text = '', sourceLang = 'auto', targetLang = 'vi' } = {}) {
    if (typeof text === 'string' && text.trim()) {
      return translate({
        text,
        sourceLang,
        targetLang,
        provider: 'chrome-builtin'
      });
    }
    const pairSource = inferSourceLanguage(text, targetLang) || resolveFallbackSource(sourceLang, targetLang);
    await getOrCreateTranslator(pool, pairSource, targetLang);
    return null;
  }

  async function dispose() {
    const pending = [...pool.values()];
    pool.clear();
    inFlight.clear();
    cache.clear();
    const settled = await Promise.allSettled(pending);
    for (const item of settled) {
      if (item.status === 'fulfilled') {
        try {
          item.value?.destroy?.();
        } catch {
          // Ignore errors when destroying pooled instances.
        }
      }
    }
  }

  function clearCache() {
    cache.clear();
  }

  return { translate, clearCache, prewarm, dispose };
}

