import { expect, it } from 'vitest';
import { loadDataset, validateDataset } from '../../extension/lib/dataset.js';

const signal = { id: 'TN-0001', type: 'TUC_NGU', lang: 'vi', text: 'Có công mài sắt', source: 'Tục ngữ Việt Nam', license: 'public-domain' };
const valid = body => async () => ({ ok: true, json: async () => body });

it('validates preview data and enforces production language minimums', () => {
  expect(validateDataset([signal])).toEqual([]);
  expect(validateDataset([signal], { minimums: true })).toHaveLength(2);
});

it('rejects duplicate IDs and Unicode-equivalent duplicate text', () => {
  const errors = validateDataset([signal, { ...signal, text: signal.text.normalize('NFD') }]);
  expect(errors.join(' ')).toMatch(/duplicate id.*duplicate text/);
});

it('treats unavailable, malformed or invalid packaged data as empty', async () => {
  await expect(loadDataset('file', valid([signal]))).resolves.toEqual([signal]);
  await expect(loadDataset('file', valid([{ ...signal, license: '' }]))).resolves.toEqual([]);
  await expect(loadDataset('file', async () => ({ ok: false }))).resolves.toEqual([]);
  await expect(loadDataset('file', async () => { throw new Error('unreadable'); })).resolves.toEqual([]);
});
