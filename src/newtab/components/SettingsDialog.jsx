import { useEffect, useRef, useState } from 'preact/hooks';
import { SOURCES, normalizeSettings } from '../../../extension/lib/settings.js';

const DYNAMIC_SCRIPT_ID = 'freshmind-translate';

async function syncSelectionContentScript(triggerMode) {
  if (!globalThis.chrome?.scripting) return true;
  if (triggerMode === 'selection-icon') {
    if (globalThis.chrome?.permissions?.request) {
      const granted = await chrome.permissions.request({ origins: ['<all_urls>'] });
      if (!granted) return false;
    }
    try {
      await chrome.scripting.unregisterContentScripts({ ids: [DYNAMIC_SCRIPT_ID] });
    } catch {
      // Ignore if not previously registered.
    }
    await chrome.scripting.registerContentScripts([{
      id: DYNAMIC_SCRIPT_ID,
      matches: ['<all_urls>'],
      js: ['content-translate.js'],
      runAt: 'document_idle',
      persistAcrossSessions: true
    }]);
    return true;
  }

  try {
    await chrome.scripting.unregisterContentScripts({ ids: [DYNAMIC_SCRIPT_ID] });
  } catch {
    // Ignore when already unregistered.
  }
  return true;
}

export function SettingsDialog({
  open,
  settings,
  browserLanguage,
  releasePolicy,
  onClose,
  onSaved,
  t
}) {
  const dialogRef = useRef(null);
  const firstSourceRef = useRef(null);
  const [language, setLanguage] = useState(settings.language);
  const [sources, setSources] = useState(settings.sources);
  const [theme, setTheme] = useState(settings.theme);
  const [showSearch, setShowSearch] = useState(settings.showSearch);
  const [translateEnabled, setTranslateEnabled] = useState(settings.translate?.enabled ?? true);
  const [translateTargetLang, setTranslateTargetLang] = useState(settings.translate?.targetLang ?? 'vi');
  const [translateMode, setTranslateMode] = useState(settings.translate?.triggerMode ?? 'context-menu');
  const [translateProvider, setTranslateProvider] = useState(settings.translate?.provider ?? 'chrome-builtin');
  const [customEndpoint, setCustomEndpoint] = useState(settings.translate?.customEndpoint ?? '');
  const [radarFeedUrl, setRadarFeedUrl] = useState(settings.radar?.feedUrl ?? '');
  const [warning, setWarning] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setLanguage(settings.language);
      setSources(settings.sources);
      setTheme(settings.theme);
      setShowSearch(settings.showSearch);
      setTranslateEnabled(settings.translate?.enabled ?? true);
      setTranslateTargetLang(settings.translate?.targetLang ?? 'vi');
      setTranslateMode(settings.translate?.triggerMode ?? 'context-menu');
      setTranslateProvider(settings.translate?.provider ?? 'chrome-builtin');
      setCustomEndpoint(settings.translate?.customEndpoint ?? '');
      setRadarFeedUrl(settings.radar?.feedUrl ?? '');
      setWarning('');
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open, settings]);

  function toggleSource(value) {
    setSources(prev => (
      prev.includes(value) ? prev.filter(item => item !== value) : [...prev, value]
    ));
  }

  async function handleModeChange(nextMode) {
    if (nextMode === 'selection-icon') {
      try {
        const granted = await syncSelectionContentScript('selection-icon');
        if (!granted) {
          setTranslateMode('context-menu');
          setWarning(t('translatePermissionDenied'));
          return;
        }
      } catch {
        setTranslateMode('context-menu');
        setWarning(t('translatePermissionDenied'));
        return;
      }
    }
    setWarning('');
    setTranslateMode(nextMode);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!sources.length) {
      setWarning(t('sourcesRequired'));
      firstSourceRef.current?.focus();
      return;
    }

    const next = normalizeSettings({
      sources,
      language,
      theme,
      showSearch: !releasePolicy.searchApproved ? settings.showSearch : showSearch,
      translate: {
        enabled: translateEnabled,
        targetLang: translateTargetLang,
        triggerMode: translateMode,
        provider: translateProvider,
        customEndpoint
      },
      radar: {
        feedUrl: radarFeedUrl
      }
    }, browserLanguage);

    setSaving(true);
    try {
      if (next.translate.triggerMode === 'context-menu') {
        await syncSelectionContentScript('context-menu');
      }
      await chrome.storage.local.set({ settings: next });
      onSaved(next);
      onClose();
    } catch {
      setWarning(t('settingsSaveError'));
    } finally {
      setSaving(false);
    }
  }

  const sourceLabels = {
    QUOTE: t('typeQuote'),
    CA_DAO: t('typeCaDao'),
    TUC_NGU: t('typeTucNgu')
  };

  return (
    <dialog
      ref={dialogRef}
      id="settings-dialog"
      aria-labelledby="settings-heading"
      onClose={onClose}
    >
      <div class="dialog-heading">
        <h2 id="settings-heading">{t('settingsTitle')}</h2>
        <button type="button" data-close-dialog onClick={() => dialogRef.current?.close()}>
          {t('closeDialog')}
        </button>
      </div>

      <form id="settings-form" class="settings-form" onSubmit={handleSubmit}>
        <div class="setting">
          <label for="setting-language">{t('settingLanguage')}</label>
          <select
            id="setting-language"
            name="language"
            value={language}
            onChange={event => setLanguage(event.currentTarget.value)}
          >
            <option value="vi">{t('languageVi')}</option>
            <option value="en">{t('languageEn')}</option>
            <option value="both" disabled={!releasePolicy.bothMode}>{t('languageBoth')}</option>
          </select>
        </div>

        <fieldset class="sources" aria-describedby="settings-source-help settings-warning">
          <legend>{t('settingSources')}</legend>
          <p id="settings-source-help" class="setting-help">{t('sourcesNote')}</p>
          {SOURCES.map((value, index) => (
            <label key={value} class="check">
              <input
                ref={index === 0 ? firstSourceRef : null}
                type="checkbox"
                name="sources"
                value={value}
                checked={sources.includes(value)}
                onChange={() => toggleSource(value)}
              />
              <span>{sourceLabels[value]}</span>
            </label>
          ))}
        </fieldset>

        <p id="settings-warning" class="warning" role="alert" hidden={!warning}>
          {warning}
        </p>

        <div class="setting">
          <label for="setting-theme">{t('settingTheme')}</label>
          <select
            id="setting-theme"
            name="theme"
            value={theme}
            onChange={event => setTheme(event.currentTarget.value)}
          >
            <option value="light">{t('themeLight')}</option>
            <option value="dark">{t('themeDark')}</option>
            <option value="system">{t('themeSystem')}</option>
          </select>
        </div>

        <label class="check">
          <input
            id="setting-search"
            type="checkbox"
            name="showSearch"
            checked={showSearch}
            disabled={!releasePolicy.searchApproved}
            onChange={event => setShowSearch(event.currentTarget.checked)}
          />
          <span>{t('settingSearch')}</span>
        </label>

        <fieldset id="settings-translate" class="sources">
          <legend>{t('settingTranslateTitle')}</legend>

          <label class="check">
            <input
              id="setting-translate-enabled"
              type="checkbox"
              checked={translateEnabled}
              onChange={event => setTranslateEnabled(event.currentTarget.checked)}
            />
            <span>{t('settingTranslateEnable')}</span>
          </label>

          <div class="setting">
            <label for="setting-translate-target">{t('settingTranslateTarget')}</label>
            <select
              id="setting-translate-target"
              value={translateTargetLang}
              onChange={event => setTranslateTargetLang(event.currentTarget.value)}
            >
              <option value="vi">{t('languageVi')}</option>
              <option value="en">{t('languageEn')}</option>
            </select>
          </div>

          <div class="setting">
            <label for="setting-translate-mode">{t('settingTranslateMode')}</label>
            <select
              id="setting-translate-mode"
              value={translateMode}
              onChange={event => void handleModeChange(event.currentTarget.value)}
            >
              <option value="context-menu">{t('translateModeContext')}</option>
              <option value="selection-icon">{t('translateModeSelection')}</option>
            </select>
          </div>

          <div class="setting">
            <label for="setting-translate-provider">{t('settingTranslateProvider')}</label>
            <select
              id="setting-translate-provider"
              value={translateProvider}
              onChange={event => setTranslateProvider(event.currentTarget.value)}
            >
              <option value="chrome-builtin">{t('translateProviderBuiltin')}</option>
              <option value="custom-http">{t('translateProviderHttp')}</option>
            </select>
          </div>

          {translateProvider === 'custom-http' && (
            <div class="setting">
              <label for="setting-translate-endpoint">{t('settingTranslateEndpoint')}</label>
              <input
                id="setting-translate-endpoint"
                type="url"
                placeholder="https://translate.example.com/api"
                value={customEndpoint}
                onInput={event => setCustomEndpoint(event.currentTarget.value)}
              />
            </div>
          )}
        </fieldset>

        <fieldset id="settings-radar" class="sources">
          <legend>{t('settingRadarTitle')}</legend>
          <p class="setting-help">{t('settingRadarHelp')}</p>
          <div class="setting">
            <label for="setting-radar-feed-url">{t('settingRadarFeedUrl')}</label>
            <input
              id="setting-radar-feed-url"
              type="url"
              placeholder="https://aha-mind-agent.example.com/api/ai-radar/feed.json"
              value={radarFeedUrl}
              onInput={event => setRadarFeedUrl(event.currentTarget.value)}
            />
          </div>
        </fieldset>

        <div class="dialog-actions">
          <button id="settings-save" class="primary" type="submit" disabled={saving}>
            {t('settingsSave')}
          </button>
        </div>
      </form>
    </dialog>
  );
}
