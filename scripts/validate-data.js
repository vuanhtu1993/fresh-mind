import { readFile } from 'node:fs/promises';
import { summarizeDataset, validateDataset } from '../extension/lib/dataset.js';

try {
  const dataset = JSON.parse(await readFile(new URL('../extension/data/quotes.json', import.meta.url), 'utf8'));
  const errors = validateDataset(dataset, { minimums: !process.argv.includes('--preview') });
  if (errors.length) {
    console.error(errors.join('\n'));
    process.exitCode = 1;
  } else {
    console.log(`Validated ${dataset.length} signals.`);
    if (process.argv.includes('--stats')) {
      console.log(JSON.stringify(summarizeDataset(dataset), null, 2));
    }
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
