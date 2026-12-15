import { useEffect, useRef, useState } from 'preact/hooks';
import { SOURCES, normalizeSettings } from '../../../extension/lib/settings.js';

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
      showSearch: !releasePolicy.searchApproved ? settings.showSearch : showSearch
    }, browserLanguage);

    setSaving(true);
    try {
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

        <div class="dialog-actions">
          <button id="settings-save" class="primary" type="submit" disabled={saving}>
            {t('settingsSave')}
          </button>
        </div>
      </form>
    </dialog>
  );
}

