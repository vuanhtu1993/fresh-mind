import { expect, it } from 'vitest';
import {
  addDaysToDateKey,
  deleteVocabItem,
  exportVocabCsv,
  getDueVocab,
  normalizeWordKey,
  readVocab,
  recordVocabReview,
  reviewVocabEntry,
  saveVocabItem,
  upsertVocabList
} from '../../extension/lib/vocab.js';

function createMemoryStorage(initial = {}) {
  const store = { ...initial };
  return {
    async get(keys) {
      if (typeof keys === 'string') return { [keys]: store[keys] };
      if (Array.isArray(keys)) {
        return Object.fromEntries(keys.map(key => [key, store[key]]));
      }
      return { ...store };
    },
    async set(patch) {
      Object.assign(store, patch);
    },
    dump() {
      return store;
    }
  };
}

it('normalizes word keys and deduplicates upserts while preserving progress', () => {
  expect(normalizeWordKey('  Resilient   Mind  ')).toBe('resilient mind');

  const first = upsertVocabList([], {
    word: 'Serendipity',
    translation: 'Sự tình cờ may mắn',
    contextSentence: 'Finding that book was pure serendipity.'
  }, '2026-12-15');
  expect(first.isNew).toBe(true);
  expect(first.entry.box).toBe(1);

  const progressed = { ...first.entry, box: 3, reviewCount: 2 };
  const second = upsertVocabList([progressed], {
    word: '  serendipity ',
    translation: 'Cơ duyên bất ngờ'
  }, '2026-12-15');
  expect(second.isNew).toBe(false);
  expect(second.list).toHaveLength(1);
  expect(second.entry.box).toBe(3);
  expect(second.entry.translation).toBe('Cơ duyên bất ngờ');
  expect(second.entry.contextSentence).toBe('Finding that book was pure serendipity.');
});

it('advances Leitner box on remembered and resets to box 1 on again', () => {
  expect(addDaysToDateKey('2026-12-15', 4)).toBe('2026-12-19');

  const box1 = { id: 'calm', word: 'calm', translation: 'bình tĩnh', box: 1, reviewCount: 0 };
  const box2 = reviewVocabEntry(box1, true, '2026-12-15');
  expect(box2.box).toBe(2);
  expect(box2.nextReviewDate).toBe('2026-12-17');
  expect(box2.reviewCount).toBe(1);

  const reset = reviewVocabEntry({ ...box2, box: 4 }, false, '2026-12-17');
  expect(reset.box).toBe(1);
  expect(reset.nextReviewDate).toBe('2026-12-18');
});

it('filters due vocab and exports RFC-4180 CSV', () => {
  const list = [
    { id: 'b', word: 'lucid', translation: 'minh mẫn', box: 3, nextReviewDate: '2026-12-15' },
    { id: 'a', word: 'ephemeral', translation: 'phù du, ngắn ngủi', box: 1, nextReviewDate: '2026-12-14' },
    { id: 'c', word: 'future', translation: 'tương lai', box: 2, nextReviewDate: '2026-12-20' }
  ];
  expect(getDueVocab(list, '2026-12-15').map(x => x.id)).toEqual(['a', 'b']);

  const csv = exportVocabCsv([list[1]]);
  expect(csv).toContain('word,translation,contextSentence,sourceUrl,box,nextReviewDate');
  expect(csv).toContain('ephemeral,"phù du, ngắn ngủi",,,1,2026-12-14');
});

it('persists save, review, and delete operations through storage', async () => {
  const storage = createMemoryStorage();
  await saveVocabItem({ word: 'Pragmatic', translation: 'Thực tế' }, '2026-12-15', storage);
  expect(await readVocab(storage)).toHaveLength(1);

  await recordVocabReview('pragmatic', true, '2026-12-15', storage);
  const afterReview = await readVocab(storage);
  expect(afterReview[0].box).toBe(2);

  await deleteVocabItem('pragmatic', storage);
  expect(await readVocab(storage)).toEqual([]);
});

it('persists ipa and pos and preserves them on upsert when omitted in subsequent updates', async () => {
  const storage = createMemoryStorage();
  const first = await saveVocabItem(
    {
      word: 'Ephemeral',
      translation: 'Phù du',
      ipa: '  /ɪˈfɛm.ər.əl/  ',
      pos: ' adj '
    },
    '2026-12-15',
    storage
  );
  expect(first.entry.ipa).toBe('/ɪˈfɛm.ər.əl/');
  expect(first.entry.pos).toBe('adj');

  const second = await saveVocabItem(
    {
      word: 'ephemeral',
      translation: 'Ngắn ngủi'
    },
    '2026-12-16',
    storage
  );
  expect(second.isNew).toBe(false);
  expect(second.entry.translation).toBe('Ngắn ngủi');
  expect(second.entry.ipa).toBe('/ɪˈfɛm.ər.əl/');
  expect(second.entry.pos).toBe('adj');

  const stored = await readVocab(storage);
  expect(stored[0].ipa).toBe('/ɪˈfɛm.ər.əl/');
  expect(stored[0].pos).toBe('adj');
});

