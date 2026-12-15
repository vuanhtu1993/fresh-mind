import { readFile } from 'node:fs/promises';
import { expect, it } from 'vitest';
import { summarizeDataset, validateDataset } from '../../extension/lib/dataset.js';

// Guardrail against accidental regressions in the packaged dataset's schema or SRS language minimums.
it('meets SRS production minimums and schema rules in quotes.json', async () => {
  const raw = await readFile(new URL('../../extension/data/quotes.json', import.meta.url), 'utf8');
  const entries = JSON.parse(raw);
  expect(validateDataset(entries, { minimums: true })).toEqual([]);
  const summary = summarizeDataset(entries);
  expect(summary.byLang.vi).toBeGreaterThanOrEqual(200);
  expect(summary.byLang.en).toBeGreaterThanOrEqual(166);
});

