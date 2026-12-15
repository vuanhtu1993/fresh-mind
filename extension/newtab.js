import { dayNumber, localDateKey, selectSignals } from './lib/daily.js';
import { loadDataset } from './lib/dataset.js';
import { releasePolicy } from './lib/release-policy.js';
import { defaultSettings, normalizeSettings } from './lib/settings.js';
import { readHistory, readPreferences, recordCalm, recordSignal } from './lib/storage.js';

const get = id => document.getElementById(id);
const t = key => chrome.i18n.getMessage(key);
const types = { QUOTE: 'typeQuote', CA_DAO: 'typeCaDao', TUC_NGU: 'typeTucNgu' };
const dateFormatter = new Intl.DateTimeFormat(chrome.i18n.getUILanguage(), { dateStyle: 'full', timeZone: 'UTC' });
const formatDate = key => dateFormatter.format(new Date(`${key}T00:00:00Z`));
const attribution = signal => signal.author ?? signal.source;
const root = document.documentElement;
const settingsForm = get('settings-form');
const settingsDialog = get('settings-dialog');
const searchSetting = get('setting-search');
const historyDialog = get('history-dialog');
const searchForm = get('search-form');
const searchInput = get('search-input');
const normalView = get('normal-view');
const calmView = get('calm-view');

const today = localDateKey();
const browserLanguage = chrome.i18n.getUILanguage();
const bothOption = get('setting-language').querySelector('[value="both"]');
const fallback = { text: t('fallbackQuote'), source: t('fallbackAttribution') };
let settings = defaultSettings(browserLanguage);
let entries = [];
let signals = [fallback];
let installId = null;
let quoteOffset = 0;
let toastTimer;
let calmStarted = null;
let calmTimer;
let searching = false;

function translate() {
  root.lang = browserLanguage;
  for (const element of document.querySelectorAll('[data-i18n]')) {
    element.textContent = t(element.dataset.i18n);
  }
  for (const element of document.querySelectorAll('[data-i18n-placeholder]')) {
    element.placeholder = t(element.dataset.i18nPlaceholder);
  }
  for (const element of document.querySelectorAll('[data-i18n-aria-label]')) {
    element.setAttribute('aria-label', t(element.dataset.i18nAriaLabel));
  }
}

function toast(key) {
  const element = get('toast');
  clearTimeout(toastTimer);
  element.hidden = false;
  element.textContent = t(key);
  toastTimer = setTimeout(() => { element.hidden = true; }, 2600);
}

function renderQuote(selected) {
  signals = selected.length ? selected : [fallback];
  const [signal, additional] = signals;
  const text = get('quote-text');
  text.textContent = signal.text;
  text.lang = signal.lang ?? browserLanguage;
  get('quote-attribution').textContent = attribution(signal);
  get('quote-type').textContent = t(types[signal.type] ?? 'fallbackType');
  const meaning = get('quote-meaning');
  meaning.textContent = signal.meaning ?? '';
  meaning.lang = signal.lang ?? browserLanguage;
  meaning.hidden = !signal.meaning;

  for (const existing of document.querySelectorAll('[data-secondary-quote]')) {
    existing.remove();
  }
  if (additional) {
    const secondary = document.createElement('p');
    secondary.className = 'meaning';
    secondary.dataset.secondaryQuote = 'true';
    secondary.lang = additional.lang;
    secondary.textContent = `“${additional.text}” — ${attribution(additional)}`;
    meaning.after(secondary);
  }
  performance.mark('freshmind-signal-rendered');
}

function applySettings() {
  if (settings.theme === 'system') delete root.dataset.theme;
  else root.dataset.theme = settings.theme;

  searchForm.hidden = !(settings.showSearch && releasePolicy.searchApproved);
  if (!searchForm.hidden && document.activeElement === document.body) {
    searchInput.focus({ preventScroll: true });
  }
}

function fillSettingsForm() {
  get('settings-warning').hidden = true;
  get('setting-language').value = settings.language;
  get('setting-theme').value = settings.theme;
  searchSetting.checked = settings.showSearch;
  for (const checkbox of settingsForm.querySelectorAll('[name="sources"]')) {
    checkbox.checked = settings.sources.includes(checkbox.value);
  }
}

get('settings-button').addEventListener('click', () => {
  fillSettingsForm();
  settingsDialog.showModal();
});

settingsForm.addEventListener('submit', async event => {
  event.preventDefault();
  const values = new FormData(settingsForm);
  const sources = values.getAll('sources');
  const warning = get('settings-warning');
  if (!sources.length) {
    warning.textContent = t('sourcesRequired');
    warning.hidden = false;
    settingsForm.querySelector('[name="sources"]').focus();
    return;
  }

  const next = normalizeSettings({
    sources,
    language: values.get('language'),
    theme: values.get('theme'),
    showSearch: searchSetting.disabled ? settings.showSearch : values.has('showSearch')
  }, browserLanguage);
  get('settings-save').disabled = true;
  try {
    await chrome.storage.local.set({ settings: next });
    settings = next;
    quoteOffset = 0;
    settingsDialog.close();
    applySettings();
    renderQuote(selectSignals(entries, settings, today, installId, releasePolicy, quoteOffset));
  } catch {
    warning.textContent = t('settingsSaveError');
    warning.hidden = false;
  } finally {
    get('settings-save').disabled = false;
  }
});

for (const button of document.querySelectorAll('[data-close-dialog]')) {
  button.addEventListener('click', () => button.closest('dialog').close());
}

get('history-button').addEventListener('click', async () => {
  const list = get('history-list');
  const empty = get('history-empty');
  list.hidden = true;
  list.replaceChildren();
  empty.hidden = true;
  historyDialog.showModal();
  try {
    const storage = await chrome.storage.local.get(['history', 'dailySignal']);
    const byId = new Map(entries.map(entry => [entry.id, entry]));
    for (const { date, quoteId } of readHistory(storage, today)) {
      const signal = byId.get(quoteId);
      if (!signal) continue;
      const item = document.createElement('li');
      const time = document.createElement('time');
      time.dateTime = date;
      time.textContent = formatDate(date);
      const quote = document.createElement('p');
      quote.lang = signal.lang;
      quote.textContent = `“${signal.text}” — ${attribution(signal)}`;
      item.append(time, quote);
      list.append(item);
    }
    list.hidden = !list.childElementCount;
    empty.hidden = !list.hidden;
  } catch {
    empty.textContent = t('historyError');
    empty.hidden = false;
  }
});

searchForm.addEventListener('submit', async event => {
  event.preventDefault();
  const text = searchInput.value.trim();
  if (!text || searching || searchForm.hidden) return;
  searching = true;
  try {
    await chrome.search.query({ text, disposition: 'CURRENT_TAB' });
  } catch {
    toast('searchError');
  } finally {
    searching = false;
  }
});

get('copy-button').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(signals.map(signal =>
      `"${signal.text}" — ${attribution(signal)}`).join('\n'));
    toast('copySuccess');
  } catch {
    toast('copyError');
  }
});

get('next-quote-button').addEventListener('click', () => {
  quoteOffset += 1;
  renderQuote(selectSignals(entries, settings, today, installId, releasePolicy, quoteOffset));
});

function finishCalm(completed) {
  if (calmStarted === null) return;
  calmStarted = null;
  clearInterval(calmTimer);
  calmView.hidden = true;
  document.body.classList.remove('calming');
  normalView.hidden = false;
  get('calm-button').focus({ preventScroll: true });
  if (completed) {
    get('calm-done').hidden = false;
    recordCalm(localDateKey()).catch(() => toast('settingsSaveError'));
  }
}

function updateCalm() {
  const elapsed = Math.max(0, Date.now() - calmStarted);
  if (elapsed >= 60_000) {
    finishCalm(true);
    return;
  }
  const remaining = Math.ceil((60_000 - elapsed) / 1000);
  get('calm-countdown').textContent = `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, '0')}`;
  const breath = t(elapsed % 10_000 < 4000 ? 'breathIn' : 'breathOut');
  const label = get('breath-label');
  if (label.textContent !== breath) label.textContent = breath;
}

get('calm-button').addEventListener('click', () => {
  if (calmStarted !== null) return;
  calmStarted = Date.now();
  normalView.hidden = true;
  calmView.hidden = false;
  document.body.classList.add('calming');
  updateCalm();
  calmTimer = setInterval(updateCalm, 100);
  get('calm-exit').focus({ preventScroll: true });
});
get('calm-exit').addEventListener('click', () => finishCalm(false));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && calmStarted !== null) {
    event.preventDefault();
    finishCalm(false);
  }
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && calmStarted !== null) updateCalm();
});

translate();
bothOption.disabled = !releasePolicy.bothMode;
searchSetting.disabled = !releasePolicy.searchApproved;
const dateLabel = get('today-date');
dateLabel.dateTime = today;
dateLabel.textContent = formatDate(today);
dateLabel.hidden = false;
root.dataset.palette = String(((dayNumber(today) % 5) + 5) % 5);
try {
  const [data, prefs] = await Promise.all([
    loadDataset(chrome.runtime.getURL('data/quotes.json')),
    readPreferences(browserLanguage, releasePolicy.rotationScope)
  ]);
  entries = data;
  settings = prefs.settings;
  installId = prefs.installId;
  applySettings();
  get('calm-done').hidden = prefs.calmDone !== today;
  const chosen = selectSignals(entries, settings, today, installId, releasePolicy, quoteOffset);
  renderQuote(chosen);
  if (chosen.length) {
    void recordSignal(today, chosen[0].id).catch(() => {});
  }
} catch {
  applySettings();
  renderQuote([]);
  toast('settingsLoadError');
}
