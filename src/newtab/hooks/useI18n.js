import { useMemo } from 'preact/hooks';

/**
 * Creates a translator and UTC date formatter backed by chrome.i18n.
 */
export function createTranslator(i18n = globalThis.chrome?.i18n) {
  const lang = i18n?.getUILanguage?.() || 'en';
  const dateFormatter = new Intl.DateTimeFormat(lang, {
    dateStyle: 'full',
    timeZone: 'UTC'
  });

  return {
    lang,
    t(key) {
      return i18n?.getMessage?.(key) || key;
    },
    formatDate(dateKey) {
      return dateFormatter.format(new Date(`${dateKey}T00:00:00Z`));
    }
  };
}

export function useI18n() {
  return useMemo(() => createTranslator(), []);
}

