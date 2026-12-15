import { describe, expect, it } from 'vitest';
import { dayNumber, localDateKey, selectSignals } from '../../extension/lib/daily.js';
import { defaultSettings } from '../../extension/lib/settings.js';

const fixture = Array.from({ length: 400 }, (_, index) => ({
  id: `QT-${String(index).padStart(4, '0')}`,
  lang: index % 2 === 0 ? 'vi' : 'en',
  type: 'QUOTE'
}));
const personal = { rotationScope: 'installation', bothMode: 'alternating' };
const dayAt = day => new Date(day * 86_400_000).toISOString().slice(0, 10);

describe('daily signal', () => {
  it('uses the local calendar day and increments over DST and leap dates', () => {
    expect(localDateKey(new Date(2024, 1, 29, 23, 59))).toBe('2024-02-29');
    expect(localDateKey(new Date(2024, 2, 1))).toBe('2024-03-01');
    expect(dayNumber('2024-03-11') - dayNumber('2024-03-10')).toBe(1);
  });

  it('is stable across input ordering and changes on a new day', () => {
    const settings = defaultSettings('en');
    const select = (entries, date) => selectSignals(entries, settings, date, 'a', personal);
    const today = select(fixture, '2026-12-11');
    expect(select(fixture.toReversed(), '2026-12-11')).toEqual(today);
    expect(select(fixture, '2026-12-12')).not.toEqual(today);
  });

  it('never repeats within a 365-day rolling window across cycle boundaries', () => {
    const settings = { ...defaultSettings('en'), language: 'both' };
    for (const start of [-200, 0, 230, 20_970]) {
      const ids = Array.from({ length: 365 }, (_, offset) =>
        selectSignals(fixture, settings, dayAt(start + offset), 'a', personal)[0].id);
      expect(new Set(ids).size).toBe(365);
    }
  });

  it('honors filters, scope and configured language policy', () => {
    const settings = { ...defaultSettings('en'), language: 'both' };
    const select = (id, policy, entries = fixture, override = {}) =>
      selectSignals(entries, { ...settings, ...override }, '2026-12-11', id, policy);
    const shared = { ...personal, rotationScope: 'shared' };
    expect(select('a', shared)).toEqual(select('b', shared));
    expect(select('a', personal)).not.toEqual(select('b', personal));
    expect(select('a', { ...personal, bothMode: 'parallel' }).map(signal => signal.lang)).toEqual(['vi', 'en']);
    expect(select('a', personal, fixture.filter(item => item.lang === 'vi'))[0].lang).toBe('vi');
    expect(select('a', personal, fixture, { sources: ['CA_DAO'] })).toEqual([]);
    expect(select('a', { ...personal, bothMode: null })).toEqual([]);
  });

  it('advances to the next quote when an offset is provided and alternates languages in both mode', () => {
    const settings = { ...defaultSettings('en'), language: 'both' };
    const first = selectSignals(fixture, settings, '2026-12-11', 'a', personal, 0);
    const second = selectSignals(fixture, settings, '2026-12-11', 'a', personal, 1);
    const third = selectSignals(fixture, settings, '2026-12-11', 'a', personal, 2);
    expect(second[0].id).not.toBe(first[0].id);
    expect(second[0].lang).not.toBe(first[0].lang);
    expect(third[0].lang).toBe(first[0].lang);
    expect(third[0].id).not.toBe(first[0].id);
  });
});
