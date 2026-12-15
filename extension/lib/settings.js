export const SOURCES = Object.freeze(['QUOTE', 'CA_DAO', 'TUC_NGU']);

export function defaultSettings(browserLanguage) {
  return {
    language: String(browserLanguage).toLowerCase().startsWith('vi') ? 'vi' : 'en',
    sources: [...SOURCES],
    theme: 'system',
    showSearch: true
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
    showSearch: typeof input.showSearch === 'boolean' ? input.showSearch : defaults.showSearch
  };
}
