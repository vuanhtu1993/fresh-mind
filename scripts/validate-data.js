import { readFile } from 'node:fs/promises';
import { summarizeDataset, validateDataset } from '../extension/lib/dataset.js';

function validateDictionary(dict) {
  const errors = [];
  if (!dict || typeof dict !== 'object' || Array.isArray(dict)) {
    errors.push('dict-en-vi.json must be a plain object.');
    return errors;
  }

  const entries = Object.entries(dict);
  if (entries.length < 100) {
    errors.push(`dict-en-vi.json must contain at least 100 entries (found ${entries.length}).`);
  }

  for (const [lemma, entry] of entries) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
      errors.push(`Dictionary entry "${lemma}" must be an object.`);
      continue;
    }
    if (!Array.isArray(entry.senses) || entry.senses.length === 0) {
      errors.push(`Dictionary entry "${lemma}" must have a non-empty senses array.`);
      continue;
    }
    for (const pair of entry.senses) {
      if (
        !Array.isArray(pair) ||
        pair.length !== 2 ||
        typeof pair[0] !== 'string' ||
        !pair[0].trim() ||
        typeof pair[1] !== 'string' ||
        !pair[1].trim()
      ) {
        errors.push(`Dictionary entry "${lemma}" has an invalid [pos, meaning] pair.`);
        break;
      }
    }
  }

  return errors;
}

try {
  const dataset = JSON.parse(await readFile(new URL('../extension/data/quotes.json', import.meta.url), 'utf8'));
  const dict = JSON.parse(await readFile(new URL('../extension/data/dict-en-vi.json', import.meta.url), 'utf8'));
  const errors = [
    ...validateDataset(dataset, { minimums: !process.argv.includes('--preview') }),
    ...validateDictionary(dict),
  ];
  if (errors.length) {
    console.error(errors.join('\n'));
    process.exitCode = 1;
  } else {
    console.log(`Validated ${dataset.length} signals and ${Object.keys(dict).length} dictionary entries.`);
    if (process.argv.includes('--stats')) {
      console.log(JSON.stringify(summarizeDataset(dataset), null, 2));
    }
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
