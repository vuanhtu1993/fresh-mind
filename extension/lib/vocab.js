export const MAX_VOCAB_ITEMS = 500;
export const LEITNER_INTERVALS = Object.freeze([1, 2, 4, 8, 16]);

function withVocabLock(action) {
  if (globalThis.navigator?.locks?.request) {
    return globalThis.navigator.locks.request('freshmind-vocab-storage', action);
  }
  return action();
}

/**
 * Normalizes a word or short phrase into a canonical deduplication key.
 */
export function normalizeWordKey(word) {
  if (typeof word !== 'string') return '';
  return word.trim().replace(/\s+/g, ' ').toLowerCase();
}

/**
 * Keeps only valid HTTP(S) URLs to prevent unsafe schemes in saved metadata.
 */
export function sanitizeHttpUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.href.slice(0, 500);
    }
    return '';
  } catch {
    return '';
  }
}

/**
 * Adds a whole number of days to a YYYY-MM-DD local date key using UTC calendar math.
 */
export function addDaysToDateKey(dateKey, days) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateKey ?? ''));
  if (!match) return String(dateKey ?? '');
  const utc = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]) + days);
  return new Date(utc).toISOString().slice(0, 10);
}

/**
 * Validates and constructs a normalized vocabulary entry.
 */
export function createVocabEntry(input, todayKey, nowIso = new Date().toISOString()) {
  const word = typeof input?.word === 'string' ? input.word.trim().replace(/\s+/g, ' ').slice(0, 120) : '';
  const translation = typeof input?.translation === 'string' ? input.translation.trim().slice(0, 300) : '';
  const id = normalizeWordKey(word);
  if (!id || !translation) {
    throw new Error('Vocabulary entry requires both word and translation.');
  }

  return {
    id,
    word,
    translation,
    contextSentence: typeof input?.contextSentence === 'string' ? input.contextSentence.trim().slice(0, 400) : '',
    sourceTitle: typeof input?.sourceTitle === 'string' ? input.sourceTitle.trim().slice(0, 160) : '',
    sourceUrl: sanitizeHttpUrl(input?.sourceUrl),
    sourceLang: typeof input?.sourceLang === 'string' && input.sourceLang ? input.sourceLang : 'en',
    targetLang: typeof input?.targetLang === 'string' && input.targetLang ? input.targetLang : 'vi',
    ipa: typeof input?.ipa === 'string' ? input.ipa.trim().slice(0, 80) : '',
    pos: typeof input?.pos === 'string' ? input.pos.trim().slice(0, 20) : '',
    box: 1,
    nextReviewDate: todayKey,
    createdAt: nowIso,
    reviewCount: 0
  };
}

/**
 * Inserts a new vocabulary entry or updates an existing one while preserving Leitner progress.
 */
export function upsertVocabList(list, input, todayKey, nowIso = new Date().toISOString()) {
  const current = Array.isArray(list) ? list : [];
  const fresh = createVocabEntry(input, todayKey, nowIso);
  const index = current.findIndex(item => item?.id === fresh.id);

  if (index >= 0) {
    const existing = current[index];
    const updated = {
      ...existing,
      word: fresh.word,
      translation: fresh.translation,
      contextSentence: fresh.contextSentence || existing.contextSentence || '',
      sourceTitle: fresh.sourceTitle || existing.sourceTitle || '',
      sourceUrl: fresh.sourceUrl || existing.sourceUrl || '',
      sourceLang: fresh.sourceLang,
      targetLang: fresh.targetLang,
      ipa: fresh.ipa || existing.ipa || '',
      pos: fresh.pos || existing.pos || ''
    };
    const nextList = [updated, ...current.filter((_, idx) => idx !== index)].slice(0, MAX_VOCAB_ITEMS);
    return { list: nextList, entry: updated, isNew: false };
  }

  const nextList = [fresh, ...current].slice(0, MAX_VOCAB_ITEMS);
  return { list: nextList, entry: fresh, isNew: true };
}

/**
 * Updates a vocabulary entry's Leitner box and next review date after a recall attempt.
 */
export function reviewVocabEntry(entry, remembered, todayKey) {
  const currentBox = Number.isInteger(entry?.box) && entry.box >= 1 && entry.box <= 5 ? entry.box : 1;
  const nextBox = remembered ? Math.min(5, currentBox + 1) : 1;
  const intervalDays = LEITNER_INTERVALS[nextBox - 1];
  return {
    ...entry,
    box: nextBox,
    nextReviewDate: addDaysToDateKey(todayKey, intervalDays),
    reviewCount: (Number.isInteger(entry?.reviewCount) ? entry.reviewCount : 0) + 1
  };
}

/**
 * Returns vocabulary entries due for review on or before todayKey, prioritizing lower boxes.
 */
export function getDueVocab(list, todayKey) {
  return (Array.isArray(list) ? list : [])
    .filter(item => item && typeof item.id === 'string' && (!item.nextReviewDate || item.nextReviewDate <= todayKey))
    .sort((a, b) => {
      const boxDiff = (a.box || 1) - (b.box || 1);
      if (boxDiff !== 0) return boxDiff;
      return String(a.nextReviewDate || '').localeCompare(String(b.nextReviewDate || ''));
    });
}

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Serializes the vocabulary list into an RFC-4180 CSV string for export/Anki import.
 */
export function exportVocabCsv(list) {
  const rows = [['word', 'translation', 'contextSentence', 'sourceUrl', 'box', 'nextReviewDate'].join(',')];
  for (const item of Array.isArray(list) ? list : []) {
    rows.push([
      escapeCsvCell(item.word),
      escapeCsvCell(item.translation),
      escapeCsvCell(item.contextSentence),
      escapeCsvCell(item.sourceUrl),
      escapeCsvCell(item.box ?? 1),
      escapeCsvCell(item.nextReviewDate ?? '')
    ].join(','));
  }
  return rows.join('\n');
}

export async function readVocab(storage = chrome.storage.local) {
  const { vocab } = await storage.get('vocab');
  return Array.isArray(vocab) ? vocab.filter(item => item && typeof item.id === 'string') : [];
}

export function saveVocabItem(input, todayKey, storage = chrome.storage.local) {
  return withVocabLock(async () => {
    const current = await readVocab(storage);
    const { list, entry, isNew } = upsertVocabList(current, input, todayKey);
    await storage.set({ vocab: list });
    return { entry, total: list.length, isNew, list };
  });
}

export function recordVocabReview(id, remembered, todayKey, storage = chrome.storage.local) {
  return withVocabLock(async () => {
    const current = await readVocab(storage);
    const nextList = current.map(item => (
      item.id === id ? reviewVocabEntry(item, remembered, todayKey) : item
    ));
    await storage.set({ vocab: nextList });
    return nextList;
  });
}

export function deleteVocabItem(id, storage = chrome.storage.local) {
  return withVocabLock(async () => {
    const current = await readVocab(storage);
    const nextList = current.filter(item => item.id !== id);
    await storage.set({ vocab: nextList });
    return nextList;
  });
}

