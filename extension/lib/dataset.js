import { SOURCES } from './settings.js';

const LICENSES = ['public-domain', 'CC0', 'CC-BY-4.0'];
const PREFIXES = { QUOTE: 'QT', CA_DAO: 'CD', TUC_NGU: 'TN' };
const length = value => [...value].length;
const nonempty = value => typeof value === 'string' && value.trim().length > 0;

export function validateDataset(entries, { minimums = false } = {}) {
  if (!Array.isArray(entries) || entries.length === 0) {
    return ['Dataset must be a nonempty array.'];
  }
  const errors = [];
  const ids = new Set();
  const texts = new Set();
  const totals = { vi: 0, en: 0 };

  entries.forEach((entry, index) => {
    const label = `Entry ${index + 1}`;
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
      errors.push(`${label} must be an object.`);
      return;
    }
    const { id, type, lang, text, author, source, meaning, license, tags } = entry;
    if (!SOURCES.includes(type)) errors.push(`${label} has an invalid type.`);
    if (typeof id !== 'string' || !new RegExp(`^${PREFIXES[type]}-\\d{4}$`).test(id) || !SOURCES.includes(type)) {
      errors.push(`${label} has an invalid id.`);
    }
    if (ids.has(id)) errors.push(`${label} has a duplicate id.`);
    ids.add(id);
    if (lang === 'vi' || lang === 'en') totals[lang]++;
    else errors.push(`${label} has an invalid language.`);
    if (!nonempty(text) || length(text.trim()) < 5 || length(text) > 300) {
      errors.push(`${label} must have 5–300 characters of text.`);
    } else {
      const canonical = text.normalize('NFC').trim().replace(/\s+/gu, ' ').toLowerCase();
      if (texts.has(canonical)) errors.push(`${label} has duplicate text.`);
      texts.add(canonical);
    }
    if ((type === 'QUOTE' || (author !== undefined && author !== null)) && !nonempty(author)) {
      errors.push(`${label} must have a valid author.`);
    }
    if (!nonempty(source)) errors.push(`${label} must have a source.`);
    if (!LICENSES.includes(license)) errors.push(`${label} must have a supported license.`);
    if (meaning !== undefined && (typeof meaning !== 'string' || length(meaning) > 200)) {
      errors.push(`${label} has an invalid meaning.`);
    }
    if (tags !== undefined && (!Array.isArray(tags) || !tags.every(nonempty))) {
      errors.push(`${label} has invalid tags.`);
    }
  });

  if (minimums && totals.vi < 200) errors.push(`At least 200 Vietnamese signals required (found ${totals.vi}).`);
  if (minimums && totals.en < 166) errors.push(`At least 166 English signals required (found ${totals.en}).`);
  return errors;
}

/** Aggregates signal counts by language, source type, and license for curation tracking. */
export function summarizeDataset(entries = []) {
  const list = Array.isArray(entries) ? entries : [];
  const byLang = { vi: 0, en: 0 };
  const byType = Object.fromEntries(SOURCES.map(source => [source, 0]));
  const byLicense = {};

  for (const entry of list) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
    if (entry.lang === 'vi' || entry.lang === 'en') byLang[entry.lang] += 1;
    if (Object.hasOwn(byType, entry.type)) byType[entry.type] += 1;
    if (nonempty(entry.license)) {
      byLicense[entry.license] = (Object.hasOwn(byLicense, entry.license) ? byLicense[entry.license] : 0) + 1;
    }
  }

  return { total: list.length, byLang, byType, byLicense };
}

export async function loadDataset(url, fetcher = fetch) {
  try {
    const response = await fetcher(url);
    if (!response.ok) return [];
    const entries = await response.json();
    return validateDataset(entries).length ? [] : entries;
  } catch {
    return [];
  }
}
