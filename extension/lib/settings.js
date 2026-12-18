import { isSafeEndpoint } from './translator.js';

export const SOURCES = Object.freeze(['QUOTE', 'CA_DAO', 'TUC_NGU']);

function defaultTranslateSettings() {
  return {
    enabled: true,
    targetLang: 'vi',
    triggerMode: 'context-menu',
    provider: 'chrome-builtin',
    customEndpoint: ''
  };
}

function normalizeTranslateSettings(translate) {
  const defaults = defaultTranslateSettings();
  const input = translate && typeof translate === 'object' ? translate : {};
  const provider = ['chrome-builtin', 'custom-http'].includes(input.provider)
    ? input.provider
    : defaults.provider;
  const customEndpoint = isSafeEndpoint(input.customEndpoint)
    ? input.customEndpoint.trim()
    : defaults.customEndpoint;

  return {
    enabled: typeof input.enabled === 'boolean' ? input.enabled : defaults.enabled,
    targetLang: ['vi', 'en'].includes(input.targetLang) ? input.targetLang : defaults.targetLang,
    triggerMode: ['context-menu', 'selection-icon'].includes(input.triggerMode)
      ? input.triggerMode
      : defaults.triggerMode,
    provider,
    customEndpoint
  };
}

function defaultRadarSettings() {
  return {
    feedUrl: ''
  };
}

function normalizeRadarSettings(radar) {
  const defaults = defaultRadarSettings();
  const input = radar && typeof radar === 'object' ? radar : {};
  const feedUrl = isSafeEndpoint(input.feedUrl)
    ? input.feedUrl.trim()
    : defaults.feedUrl;
  return { feedUrl };
}

export function defaultSettings(browserLanguage) {
  return {
    language: String(browserLanguage).toLowerCase().startsWith('vi') ? 'vi' : 'en',
    sources: [...SOURCES],
    theme: 'system',
    showSearch: true,
    translate: defaultTranslateSettings(),
    radar: defaultRadarSettings()
  };
}

export function normalizeSettings(settings, browserLanguage) {
  const defaults = defaultSettings(browserLanguage);
  const input = settings ?? {};
  const sources = Array.isArray(input.sources)
    ? SOURCES.filter(source => input.sources.includes(source))
    : [];
  return {
    language: ['vi', 'en', 'both'].includes(input.language) ? input.language : defaults.language,
    sources: sources.length ? sources : defaults.sources,
    theme: ['light', 'dark', 'system'].includes(input.theme) ? input.theme : defaults.theme,
    showSearch: typeof input.showSearch === 'boolean' ? input.showSearch : defaults.showSearch,
    translate: normalizeTranslateSettings(input.translate),
    radar: normalizeRadarSettings(input.radar)
  };
}
