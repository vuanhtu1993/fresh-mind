/**
 * Offline English-Vietnamese dictionary lookup & lemmatization utilities.
 * Designed for zero-network, lazy-loaded in-memory lookups inside the extension.
 */

const SINGLE_WORD_RE = /^[A-Za-z][A-Za-z'-]{0,48}$/;

/**
 * Common irregular verb, noun, and adjective/adverb mappings to base lemmas.
 */
const IRREGULAR_LEMMAS = new Map([
  ['went', 'go'],
  ['gone', 'go'],
  ['goes', 'go'],
  ['did', 'do'],
  ['done', 'do'],
  ['does', 'do'],
  ['made', 'make'],
  ['took', 'take'],
  ['taken', 'take'],
  ['gave', 'give'],
  ['given', 'give'],
  ['saw', 'see'],
  ['seen', 'see'],
  ['came', 'come'],
  ['knew', 'know'],
  ['known', 'know'],
  ['thought', 'think'],
  ['found', 'find'],
  ['got', 'get'],
  ['gotten', 'get'],
  ['built', 'build'],
  ['sent', 'send'],
  ['spent', 'spend'],
  ['held', 'hold'],
  ['kept', 'keep'],
  ['wrote', 'write'],
  ['written', 'write'],
  ['read', 'read'],
  ['led', 'lead'],
  ['ran', 'run'],
  ['began', 'begin'],
  ['begun', 'begin'],
  ['better', 'good'],
  ['best', 'good'],
  ['worse', 'bad'],
  ['worst', 'bad'],
  ['children', 'child'],
  ['people', 'person'],
  ['mice', 'mouse'],
  ['feet', 'foot'],
  ['teeth', 'tooth'],
  ['men', 'man'],
  ['women', 'woman'],
  ['had', 'have'],
  ['has', 'have'],
  ['was', 'be'],
  ['were', 'be'],
  ['been', 'be'],
  ['am', 'be'],
  ['is', 'be'],
  ['are', 'be'],
  ['said', 'say'],
  ['told', 'tell'],
  ['left', 'leave'],
  ['felt', 'feel'],
  ['brought', 'bring'],
  ['bought', 'buy'],
  ['caught', 'catch'],
  ['taught', 'teach'],
  ['understood', 'understand'],
  ['spoke', 'speak'],
  ['spoken', 'speak'],
  ['broke', 'break'],
  ['broken', 'break'],
  ['chose', 'choose'],
  ['chosen', 'choose'],
  ['drove', 'drive'],
  ['driven', 'drive'],
  ['fell', 'fall'],
  ['fallen', 'fall'],
  ['flew', 'fly'],
  ['flown', 'fly'],
  ['forgot', 'forget'],
  ['forgotten', 'forget'],
  ['grew', 'grow'],
  ['grown', 'grow'],
  ['heard', 'hear'],
  ['lost', 'lose'],
  ['met', 'meet'],
  ['paid', 'pay'],
  ['put', 'put'],
  ['set', 'set'],
  ['sat', 'sit'],
  ['stood', 'stand'],
  ['won', 'win'],
]);

/**
 * Returns true if the trimmed input is a single English word (letters, hyphens, apostrophes).
 * @param {string} text
 * @returns {boolean}
 */
export function isSingleEnglishWord(text) {
  if (typeof text !== 'string') return false;
  return SINGLE_WORD_RE.test(text.trim());
}

/**
 * Adds stem and de-doubled consonant variant if the stem ends with a doubled consonant
 * (e.g., "stopp" -> "stop", "runn" -> "run").
 * @param {Set<string>} candidates
 * @param {string} stem
 */
function addStemWithDedup(candidates, stem) {
  if (!stem) return;
  candidates.add(stem);
  if (
    stem.length >= 3 &&
    stem[stem.length - 1] === stem[stem.length - 2] &&
    /[bcdfghjklmnpqrstvwxyz]/.test(stem[stem.length - 1])
  ) {
    candidates.add(stem.slice(0, -1));
  }
}

/**
 * Generates deduplicated lowercase lemma candidates for an English word.
 * @param {string} rawWord
 * @returns {string[]}
 */
export function lemmatizeCandidates(rawWord) {
  if (typeof rawWord !== 'string') return [];
  const lower = rawWord.trim().toLowerCase();
  if (!lower) return [];

  const candidates = new Set([lower]);

  const irregular = IRREGULAR_LEMMAS.get(lower);
  if (irregular) {
    candidates.add(irregular);
  }

  // Plural / 3rd-person singular rules
  if (lower.endsWith('ies') && lower.length > 3) {
    candidates.add(`${lower.slice(0, -3)}y`);
  }
  if (lower.endsWith('es') && lower.length > 2) {
    candidates.add(lower.slice(0, -2));
    candidates.add(lower.slice(0, -1));
  }
  if (lower.endsWith('s') && lower.length > 1) {
    candidates.add(lower.slice(0, -1));
  }

  // Past tense / past participle rules
  if (lower.endsWith('ied') && lower.length > 3) {
    candidates.add(`${lower.slice(0, -3)}y`);
  }
  if (lower.endsWith('ed') && lower.length > 2) {
    const stem = lower.slice(0, -2);
    addStemWithDedup(candidates, stem);
    candidates.add(lower.slice(0, -1));
  }

  // Present participle / gerund rules
  if (lower.endsWith('ing') && lower.length > 3) {
    const stem = lower.slice(0, -3);
    addStemWithDedup(candidates, stem);
    candidates.add(`${stem}e`);
  }

  // Comparative / agentive -er
  if (lower.endsWith('er') && lower.length > 2) {
    const stem = lower.slice(0, -2);
    addStemWithDedup(candidates, stem);
    candidates.add(lower.slice(0, -1));
  }

  // Superlative -est
  if (lower.endsWith('est') && lower.length > 3) {
    const stem = lower.slice(0, -3);
    addStemWithDedup(candidates, stem);
    candidates.add(lower.slice(0, -2));
  }

  // Adverb -ly
  if (lower.endsWith('ily') && lower.length > 3) {
    candidates.add(`${lower.slice(0, -3)}y`);
  }
  if (lower.endsWith('ly') && lower.length > 2) {
    candidates.add(lower.slice(0, -2));
  }

  return [...candidates];
}

async function defaultLoadData() {
  if (typeof chrome !== 'undefined' && chrome?.runtime?.getURL) {
    const response = await fetch(chrome.runtime.getURL('data/dict-en-vi.json'));
    if (!response.ok) {
      throw new Error(`Failed to load dictionary (${response.status})`);
    }
    return response.json();
  }
  throw new Error('chrome.runtime.getURL is unavailable; provide a custom loadData function');
}

/**
 * Creates a lazy-loaded dictionary service backed by an in-memory Map.
 * @param {object} [options]
 * @param {() => Promise<Record<string, { ipa?: string, senses: [string, string][] }> | Map>} [options.loadData]
 */
export function createDictionaryService({ loadData = defaultLoadData } = {}) {
  let mapPromise = null;

  async function getDictionaryMap() {
    if (!mapPromise) {
      mapPromise = Promise.resolve()
        .then(() => loadData())
        .then((raw) => {
          if (raw instanceof Map) return raw;
          if (!raw || typeof raw !== 'object') {
            throw new Error('Dictionary data must be a plain object or Map');
          }
          return new Map(Object.entries(raw));
        })
        .catch((error) => {
          // Clear failed promise so subsequent calls can retry loading.
          mapPromise = null;
          throw error;
        });
    }
    return mapPromise;
  }

  return {
    /**
     * Looks up a single English word using lemmatization candidates.
     * @param {string} rawWord
     * @returns {Promise<{ lemma: string, ipa: string, senses: [string, string][], primaryTranslation: string } | null>}
     */
    async lookup(rawWord) {
      if (!isSingleEnglishWord(rawWord)) {
        return null;
      }

      const dictMap = await getDictionaryMap();
      const candidates = lemmatizeCandidates(rawWord);

      for (const candidate of candidates) {
        const entry = dictMap.get(candidate);
        if (entry && Array.isArray(entry.senses) && entry.senses.length > 0) {
          return {
            lemma: candidate,
            ipa: entry.ipa || '',
            senses: entry.senses,
            primaryTranslation: entry.senses[0][1],
          };
        }
      }

      return null;
    },

    /**
     * Clears the cached dictionary Map/promise.
     */
    clearCache() {
      mapPromise = null;
    },
  };
}
