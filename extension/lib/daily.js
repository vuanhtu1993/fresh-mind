const DAY_MS = 86_400_000;

export function localDateKey(date = new Date()) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function dayNumber(dateKey) {
  return Math.floor(Date.parse(`${dateKey}T00:00:00Z`) / DAY_MS);
}

export function hash32(text) {
  let hash = 2166136261;
  for (const character of text) {
    hash = Math.imul(hash ^ character.codePointAt(0), 16777619);
  }
  return hash >>> 0;
}

export function cyclicSignal(entries, dayIndex, seed) {
  if (!entries.length) return null;
  // A fixed permutation repeated as a cycle avoids collisions at year boundaries.
  const ordered = entries.map(entry => [entry, hash32(`${seed}:${entry.id}`)])
    .sort(([a, scoreA], [b, scoreB]) => (scoreA - scoreB) || (a.id < b.id ? -1 : 1));
  const index = ((dayIndex % ordered.length) + ordered.length) % ordered.length;
  return ordered[index][0];
}

export function availableSignals(entries, settings, language) {
  return entries.filter(entry => entry.lang === language && settings.sources.includes(entry.type));
}

export function selectSignals(entries, settings, date, installId, policy, offset = 0) {
  const index = dayNumber(date) + offset;
  const scope = policy.rotationScope === 'installation' ? installId : 'shared';
  const seed = [scope, settings.language, ...settings.sources].join('/');
  const pick = (language, position) => cyclicSignal(
    availableSignals(entries, settings, language), position, `${seed}/${language}`
  );

  if (settings.language !== 'both') return [pick(settings.language, index)].filter(Boolean);
  if (policy.bothMode === 'parallel') return [pick('vi', index), pick('en', index)].filter(Boolean);
  if (policy.bothMode === 'alternating') {
    // When one source filter yields a single language, use its full sequence.
    const available = ['vi', 'en'].filter(language => availableSignals(entries, settings, language).length);
    if (available.length === 1) return [pick(available[0], index)];
    const language = index % 2 === 0 ? 'vi' : 'en';
    return [pick(language, Math.floor(index / 2))].filter(Boolean);
  }

  return [];
}
