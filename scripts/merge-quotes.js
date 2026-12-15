import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { validateDataset } from '../extension/lib/dataset.js';
import { SOURCES } from '../extension/lib/settings.js';

const PREFIXES = { QUOTE: 'QT', CA_DAO: 'CD', TUC_NGU: 'TN' };
const ID_PATTERN = /^(QT|CD|TN)-(\d{4})$/;
const DATASET_URL = new URL('../extension/data/quotes.json', import.meta.url);

function canonicalizeText(text) {
  return text.normalize('NFC').trim().replace(/\s+/gu, ' ').toLowerCase();
}

function recordExplicitId(id, maxIdByPrefix) {
  if (typeof id !== 'string') return;
  const match = ID_PATTERN.exec(id);
  if (match && Object.hasOwn(maxIdByPrefix, match[1])) {
    maxIdByPrefix[match[1]] = Math.max(maxIdByPrefix[match[1]], Number(match[2]));
  }
}

/**
 * Merges incoming quote drafts into an existing dataset, deduplicating by NFC-normalized
 * text, assigning sequential prefix IDs for missing/empty IDs, and validating the result.
 */
export function mergeQuotes(existingEntries, incomingDrafts) {
  if (!Array.isArray(existingEntries) || !Array.isArray(incomingDrafts)) {
    return {
      merged: [],
      addedCount: 0,
      skippedDuplicates: 0,
      errors: ['Both existingEntries and incomingDrafts must be arrays.']
    };
  }

  const maxIdByPrefix = Object.fromEntries(SOURCES.map(source => [PREFIXES[source], 0]));
  const seenTexts = new Set();
  const merged = existingEntries.map(entry => (entry && typeof entry === 'object' && !Array.isArray(entry) ? { ...entry } : entry));

  for (const entry of existingEntries) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
    recordExplicitId(entry.id, maxIdByPrefix);
    if (typeof entry.text === 'string' && entry.text.trim().length > 0) {
      seenTexts.add(canonicalizeText(entry.text));
    }
  }

  // Reserve explicit IDs present in incoming drafts so auto-assigned IDs never collide with them.
  for (const draft of incomingDrafts) {
    if (draft && typeof draft === 'object' && !Array.isArray(draft)) {
      recordExplicitId(draft.id, maxIdByPrefix);
    }
  }

  let addedCount = 0;
  let skippedDuplicates = 0;

  for (const draft of incomingDrafts) {
    if (!draft || typeof draft !== 'object' || Array.isArray(draft)) {
      merged.push(draft);
      addedCount += 1;
      continue;
    }

    if (typeof draft.text === 'string' && draft.text.trim().length > 0) {
      const canonical = canonicalizeText(draft.text);
      if (seenTexts.has(canonical)) {
        skippedDuplicates += 1;
        continue;
      }
      seenTexts.add(canonical);
    }

    const entry = { ...draft };
    if (typeof entry.text === 'string') {
      entry.text = entry.text.normalize('NFC');
    }

    const needsId = entry.id === undefined || entry.id === null || (typeof entry.id === 'string' && entry.id.trim() === '');
    if (needsId && Object.hasOwn(PREFIXES, entry.type)) {
      const prefix = PREFIXES[entry.type];
      maxIdByPrefix[prefix] += 1;
      entry.id = `${prefix}-${String(maxIdByPrefix[prefix]).padStart(4, '0')}`;
    }

    merged.push(entry);
    addedCount += 1;
  }

  const errors = validateDataset(merged);
  return { merged, addedCount, skippedDuplicates, errors };
}

async function runCli(argv = process.argv.slice(2)) {
  const dryRun = argv.includes('--dry-run');
  const draftArg = argv.find(arg => !arg.startsWith('--'));
  if (!draftArg) {
    console.error('Usage: node scripts/merge-quotes.js <draft.json> [--dry-run]');
    process.exitCode = 1;
    return;
  }

  try {
    const existing = JSON.parse(await readFile(DATASET_URL, 'utf8'));
    const drafts = JSON.parse(await readFile(resolve(process.cwd(), draftArg), 'utf8'));
    const result = mergeQuotes(existing, drafts);

    if (result.errors.length > 0) {
      console.error(result.errors.join('\n'));
      process.exitCode = 1;
      return;
    }

    if (!dryRun) {
      await writeFile(DATASET_URL, `${JSON.stringify(result.merged, null, 2)}\n`, 'utf8');
    }
    console.log(
      `Added ${result.addedCount} signals, skipped ${result.skippedDuplicates} duplicates, 0 errors. Total: ${result.merged.length}.`
    );
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

const isMain = Boolean(process.argv[1]) && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (isMain) {
  await runCli();
}
