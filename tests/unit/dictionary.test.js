import { readFile } from 'node:fs/promises';
import { describe, expect, it, vi } from 'vitest';
import {
  createDictionaryService,
  isSingleEnglishWord,
  lemmatizeCandidates,
} from '../../extension/lib/dictionary.js';

describe('isSingleEnglishWord', () => {
  it('accepts single English words with optional hyphens or apostrophes', () => {
    expect(isSingleEnglishWord('sentence')).toBe(true);
    expect(isSingleEnglishWord('  Offers  ')).toBe(true);
    expect(isSingleEnglishWord("don't")).toBe(true);
    expect(isSingleEnglishWord('map-reduce')).toBe(true);
  });

  it('rejects empty strings, multi-word phrases, digits, and non-strings', () => {
    expect(isSingleEnglishWord('')).toBe(false);
    expect(isSingleEnglishWord('   ')).toBe(false);
    expect(isSingleEnglishWord('two words')).toBe(false);
    expect(isSingleEnglishWord('word123')).toBe(false);
    expect(isSingleEnglishWord('hello!')).toBe(false);
    expect(isSingleEnglishWord(null)).toBe(false);
    expect(isSingleEnglishWord('a'.repeat(50))).toBe(false);
  });
});

describe('lemmatizeCandidates', () => {
  it('generates expected base lemma candidates for inflected forms', () => {
    expect(lemmatizeCandidates('offers')).toContain('offer');
    expect(lemmatizeCandidates('sentences')).toContain('sentence');
    expect(lemmatizeCandidates('decoding')).toContain('decode');
    expect(lemmatizeCandidates('studied')).toContain('study');
    expect(lemmatizeCandidates('running')).toContain('run');
    expect(lemmatizeCandidates('went')).toContain('go');
    expect(lemmatizeCandidates('stopped')).toContain('stop');
  });

  it('returns deduplicated lowercase candidates', () => {
    const candidates = lemmatizeCandidates('  Offers ');
    expect(candidates[0]).toBe('offers');
    expect(new Set(candidates).size).toBe(candidates.length);
  });
});

describe('createDictionaryService', () => {
  it('handles lookup hits, misses, and non-word inputs', async () => {
    const loadData = vi.fn(async () => ({
      offer: {
        ipa: '/ˈɒf.ər/',
        senses: [['v', 'mang lại, cung cấp, đề nghị']],
      },
    }));

    const service = createDictionaryService({ loadData });

    const hit = await service.lookup('Offers');
    expect(hit).toEqual({
      lemma: 'offer',
      ipa: '/ˈɒf.ər/',
      senses: [['v', 'mang lại, cung cấp, đề nghị']],
      primaryTranslation: 'mang lại, cung cấp, đề nghị',
    });

    const miss = await service.lookup('nonexistentword');
    expect(miss).toBeNull();

    const invalid = await service.lookup('multiple words');
    expect(invalid).toBeNull();
  });

  it('lazy-loads dictionary data only once across repeated lookups', async () => {
    const loadData = vi.fn(async () => ({
      sentence: {
        ipa: '/ˈsen.təns/',
        senses: [['n', 'câu (ngữ pháp); bản án']],
      },
    }));

    const service = createDictionaryService({ loadData });

    await Promise.all([
      service.lookup('sentence'),
      service.lookup('sentences'),
      service.lookup('unknown'),
    ]);

    expect(loadData).toHaveBeenCalledTimes(1);

    service.clearCache();
    await service.lookup('sentence');
    expect(loadData).toHaveBeenCalledTimes(2);
  });

  it('clears cached promise on load failure so future calls can retry', async () => {
    const loadData = vi
      .fn()
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce({
        decode: {
          ipa: '/ˌdiːˈkəʊd/',
          senses: [['v', 'giải mã, đọc hiểu tín hiệu']],
        },
      });

    const service = createDictionaryService({ loadData });

    await expect(service.lookup('decode')).rejects.toThrow('Network error');
    const retryResult = await service.lookup('decoding');
    expect(retryResult?.lemma).toBe('decode');
    expect(loadData).toHaveBeenCalledTimes(2);
  });

  it('loads real dict-en-vi.json and resolves Offers and sentence accurately', async () => {
    const service = createDictionaryService({
      loadData: async () =>
        JSON.parse(
          await readFile(new URL('../../extension/data/dict-en-vi.json', import.meta.url), 'utf8'),
        ),
    });

    const offersResult = await service.lookup('Offers');
    expect(offersResult).toEqual({
      lemma: 'offer',
      ipa: '/ˈɒf.ər/',
      senses: [
        ['v', 'mang lại, cung cấp, đề nghị'],
        ['n', 'lời đề nghị, ưu đãi'],
      ],
      primaryTranslation: 'mang lại, cung cấp, đề nghị',
    });

    const sentenceResult = await service.lookup('sentence');
    expect(sentenceResult).toEqual({
      lemma: 'sentence',
      ipa: '/ˈsen.təns/',
      senses: [
        ['n', 'câu (ngữ pháp); bản án'],
        ['v', 'kết án, tuyên án'],
      ],
      primaryTranslation: 'câu (ngữ pháp); bản án',
    });
  });
});
