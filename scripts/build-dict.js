/**
 * Build offline English-Vietnamese dictionary JSON from Wiktionary/Kaikki JSONL dumps.
 *
 * Data attribution & licensing:
 * - Kaikki / Wiktionary extracts: CC BY-SA 3.0 (https://kaikki.org / https://en.wiktionary.org)
 * - NGSL (New General Service List) frequency ranking: CC BY-SA 4.0 (https://www.newgeneralservicelist.com)
 *
 * Usage:
 *   node scripts/build-dict.js --input <jsonlPath> --limit <n> [--output <jsonPath>]
 */

import { createReadStream } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { createInterface } from 'node:readline';

const DEFAULT_OUTPUT = new URL('../extension/data/dict-en-vi.json', import.meta.url);
const POS_MAP = new Map([
  ['noun', 'n'],
  ['verb', 'v'],
  ['adj', 'adj'],
  ['adjective', 'adj'],
  ['adv', 'adv'],
  ['adverb', 'adv'],
  ['prep', 'prep'],
  ['preposition', 'prep'],
  ['conj', 'conj'],
  ['conjunction', 'conj'],
  ['pron', 'pron'],
  ['pronoun', 'pron'],
]);

function parseArgs(argv) {
  const args = { input: '', limit: 5000, output: '' };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--input' && argv[i + 1]) {
      args.input = argv[i + 1];
      i += 1;
    } else if (token === '--limit' && argv[i + 1]) {
      const parsed = Number.parseInt(argv[i + 1], 10);
      if (Number.isFinite(parsed) && parsed > 0) {
        args.limit = parsed;
      }
      i += 1;
    } else if (token === '--output' && argv[i + 1]) {
      args.output = argv[i + 1];
      i += 1;
    }
  }
  return args;
}

function extractIpa(record) {
  if (!Array.isArray(record.sounds)) return '';
  for (const sound of record.sounds) {
    if (sound && typeof sound.ipa === 'string' && sound.ipa.trim()) {
      return sound.ipa.trim();
    }
  }
  return '';
}

function extractMeaning(sense, record) {
  if (Array.isArray(sense?.translations)) {
    const vi = sense.translations.find((t) => t?.code === 'vi' && typeof t?.word === 'string' && t.word.trim());
    if (vi) return vi.word.trim();
  }
  if (Array.isArray(record?.translations)) {
    const vi = record.translations.find((t) => t?.code === 'vi' && typeof t?.word === 'string' && t.word.trim());
    if (vi) return vi.word.trim();
  }
  if (Array.isArray(sense?.glosses) && typeof sense.glosses[0] === 'string') {
    return sense.glosses[0].trim();
  }
  return '';
}

async function buildDictionary({ input, limit, output }) {
  if (!input) {
    console.error('Usage: node scripts/build-dict.js --input <jsonlPath> --limit <n> [--output <jsonPath>]');
    process.exitCode = 1;
    return;
  }

  const dict = Object.create(null);
  const rl = createInterface({
    input: createReadStream(input, { encoding: 'utf8' }),
    crlfDelay: Infinity,
  });

  for await (const line of rl) {
    if (!line.trim()) continue;
    let record;
    try {
      record = JSON.parse(line);
    } catch {
      continue;
    }

    if (record.lang_code && record.lang_code !== 'en') continue;
    if (typeof record.word !== 'string') continue;

    const lemma = record.word.trim().toLowerCase();
    if (!/^[a-z][a-z'-]{0,48}$/.test(lemma)) continue;

    const pos = POS_MAP.get(String(record.pos || '').toLowerCase()) || String(record.pos || 'n').toLowerCase();
    const ipa = extractIpa(record);
    const senses = Array.isArray(record.senses) ? record.senses : [];

    for (const sense of senses) {
      const meaning = extractMeaning(sense, record);
      if (!meaning) continue;

      if (!dict[lemma]) {
        if (Object.keys(dict).length >= limit) break;
        dict[lemma] = { ipa, senses: [] };
      } else if (!dict[lemma].ipa && ipa) {
        dict[lemma].ipa = ipa;
      }

      const exists = dict[lemma].senses.some(([p, m]) => p === pos && m === meaning);
      if (!exists && dict[lemma].senses.length < 5) {
        dict[lemma].senses.push([pos, meaning]);
      }
    }

    if (Object.keys(dict).length >= limit) {
      rl.close();
      break;
    }
  }

  const target = output || DEFAULT_OUTPUT;
  await writeFile(target, `${JSON.stringify(dict, null, 2)}\n`, 'utf8');
  console.log(`Built dictionary with ${Object.keys(dict).length} entries.`);
}

const args = parseArgs(process.argv.slice(2));
buildDictionary(args).catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
