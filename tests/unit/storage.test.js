import { afterEach, expect, it, vi } from 'vitest';
import { initializeInstallation, readHistory, recordCalm, recordSignal } from '../../extension/lib/storage.js';

function setup() {
  const values = {};
  const storage = {
    get: async keys => Object.fromEntries([keys].flat().map(key => [key, structuredClone(values[key])])),
    set: async update => Object.assign(values, structuredClone(update))
  };
  let inFlight = Promise.resolve();
  vi.stubGlobal('navigator', {
    locks: {
      request: (_name, action) => {
        const next = inFlight.then(action);
        inFlight = next.catch(() => {});
        return next;
      }
    }
  });
  return { values, storage };
}

afterEach(() => vi.unstubAllGlobals());

it('parallel tabs share one newly generated installation ID', async () => {
  const { storage } = setup();
  const createId = vi.fn(() => 'new-installation');
  const ids = await Promise.all(Array.from({ length: 5 }, () => initializeInstallation(storage, createId)));
  expect(new Set(ids)).toEqual(new Set(['new-installation']));
  expect(createId).toHaveBeenCalledTimes(1);
});

it('stores seven previous days even if an older tab saves later', async () => {
  const { storage, values } = setup();
  const publish = day => {
    const iso = `2030-01-${String(day).padStart(2, '0')}`;
    return recordSignal(iso, `QT-${day}`, storage);
  };
  await Promise.all([publish(10), publish(8), publish(9), publish(4), publish(7), publish(6), publish(5), publish(3), publish(1)]);
  expect(values.dailySignal.date).toBe('2030-01-10');
  expect(values.history).toHaveLength(7);
  expect(readHistory(values, '2030-01-10').map(row => row.quoteId)).toEqual(
    ['QT-9', 'QT-8', 'QT-7', 'QT-6', 'QT-5', 'QT-4', 'QT-3']
  );
  expect(readHistory(values, '2030-01-11')[0].quoteId).toBe('QT-10');
});

it('keeps the most recent calm completion when writes arrive out of order', async () => {
  const { storage, values } = setup();
  await Promise.all([recordCalm('2030-01-11', storage), recordCalm('2030-01-10', storage)]);
  expect(values.calmDone).toBe('2030-01-11');
});
