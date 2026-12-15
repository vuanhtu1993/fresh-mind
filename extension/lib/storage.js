import { normalizeSettings } from './settings.js';

function withStorageLock(action) {
  return navigator.locks.request('freshmind-local-storage', action);
}

export function initializeInstallation(storage = chrome.storage.local, createId = () => crypto.randomUUID()) {
  return withStorageLock(async () => {
    const { installId } = await storage.get('installId');
    if (typeof installId === 'string' && installId) return installId;
    const id = createId();
    await storage.set({ installId: id });
    return id;
  });
}

export async function readPreferences(browserLanguage, rotationScope, storage = chrome.storage.local) {
  const [installId, { settings, calmDone }] = await Promise.all([
    rotationScope === 'installation' ? initializeInstallation(storage) : null,
    storage.get(['settings', 'calmDone'])
  ]);
  return { installId, settings: normalizeSettings(settings, browserLanguage), calmDone };
}

export function previousSignals(history, today) {
  return (Array.isArray(history) ? history : [])
    .filter(record => typeof record?.date === 'string' && typeof record.quoteId === 'string' && record.date < today)
    .sort((a, b) => b.date.localeCompare(a.date)).slice(0, 7);
}

export function readHistory({ history, dailySignal }, today) {
  const records = Array.isArray(history) ? [...history, dailySignal] : [dailySignal];
  return previousSignals(records, today);
}

export function recordSignal(date, quoteId, storage = chrome.storage.local) {
  return withStorageLock(async () => {
    const state = await storage.get(['history', 'dailySignal']);
    const record = { date, quoteId };
    const latest = state.dailySignal;
    if (latest?.date === date && latest.quoteId === quoteId) return;
    if (latest?.date > date) {
      const history = readHistory(state, latest.date).filter(item => item.date !== date);
      await storage.set({ history: previousSignals([...history, record], latest.date) });
    } else {
      await storage.set({ history: readHistory(state, date), dailySignal: record });
    }
  });
}

export function recordCalm(date, storage = chrome.storage.local) {
  return withStorageLock(async () => {
    const { calmDone } = await storage.get('calmDone');
    if (typeof calmDone !== 'string' || calmDone < date) await storage.set({ calmDone: date });
  });
}
