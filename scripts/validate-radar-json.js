import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeNewsItems } from '../extension/lib/ai-news.js';

/**
 * Strips common tracking query params so duplicate links are caught reliably.
 */
function canonicalizeUrl(rawUrl) {
  const parsed = new URL(rawUrl);
  for (const key of [...parsed.searchParams.keys()]) {
    if (key.startsWith('utm_') || key === 'ref' || key === 'fbclid') {
      parsed.searchParams.delete(key);
    }
  }
  return parsed.toString();
}

function isSpecificPermalink(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const segments = parsed.pathname.split('/').filter(Boolean);
    return segments.length >= 2 || (segments.length >= 1 && parsed.search.length > 1);
  } catch {
    return false;
  }
}

/**
 * Validates an AI Radar JSON payload (v2 envelope or v1 array when allowV1 is true).
 */
export function validateRadarPayload(payload, options = {}) {
  const {
    allowV1 = false,
    minItems = 10,
    enforceRatio = true,
    minCommunityRatio = 0.65,
    maxCommunityRatio = 0.9
  } = options;

  const errors = [];
  const warnings = [];

  const isArray = Array.isArray(payload);
  if (!isArray && (!payload || typeof payload !== 'object')) {
    return {
      ok: false,
      errors: ['Payload must be a JSON object (v2 envelope) or array.'],
      warnings,
      stats: { total: 0, community: 0, official: 0, communityRatio: 0, sources: {} }
    };
  }

  if (isArray && !allowV1) {
    errors.push('Payload must be a v2 envelope { version: 2, generatedAt, items }.');
  }

  if (!isArray) {
    if (payload.version !== 2) {
      errors.push(`Expected version: 2, received ${JSON.stringify(payload.version)}.`);
    }
    if (!payload.generatedAt || Number.isNaN(Date.parse(String(payload.generatedAt)))) {
      errors.push('Missing or invalid ISO-8601 generatedAt timestamp.');
    }
  }

  const rawItems = isArray ? payload : payload.items;
  if (!Array.isArray(rawItems)) {
    return {
      ok: false,
      errors: [...errors, 'items must be an array.'],
      warnings,
      stats: { total: 0, community: 0, official: 0, communityRatio: 0, sources: {} }
    };
  }

  if (rawItems.length < minItems) {
    errors.push(`Expected at least ${minItems} items, found ${rawItems.length}.`);
  }

  const seenIds = new Set();
  const seenUrls = new Set();
  const sources = {};
  let community = 0;
  let official = 0;

  rawItems.forEach((raw, idx) => {
    const normalized = normalizeNewsItems([raw]);
    if (!normalized.length) {
      errors.push(`items[${idx}] failed normalization (invalid provider/source, title, or non-https url).`);
      return;
    }

    const item = normalized[0];
    if (!isSpecificPermalink(item.url)) {
      errors.push(`items[${idx}] url is not a specific https permalink: ${item.url}`);
    } else {
      const canonical = canonicalizeUrl(item.url);
      if (seenUrls.has(canonical)) {
        errors.push(`Duplicate url detected at items[${idx}]: ${canonical}`);
      }
      seenUrls.add(canonical);
    }

    if (seenIds.has(item.id)) {
      errors.push(`Duplicate id detected at items[${idx}]: ${item.id}`);
    }
    seenIds.add(item.id);

    if (!String(raw?.whyItMatters ?? '').trim()) {
      errors.push(`items[${idx}] (${item.id}) is missing whyItMatters.`);
    }

    if (!item.publishedAt) {
      warnings.push(`items[${idx}] (${item.id}) has missing or invalid publishedAt.`);
    }

    if (item.sourceType === 'community') {
      community += 1;
    } else {
      official += 1;
    }
    const sourceKey = item.source || item.provider;
    sources[sourceKey] = (sources[sourceKey] || 0) + 1;
  });

  const total = community + official;
  const communityRatio = total > 0 ? Number((community / total).toFixed(2)) : 0;

  if (enforceRatio && total > 0) {
    if (communityRatio < minCommunityRatio || communityRatio > maxCommunityRatio) {
      errors.push(
        `Community ratio ${Math.round(communityRatio * 100)}% is outside target 80/20 bounds (${Math.round(minCommunityRatio * 100)}%-${Math.round(maxCommunityRatio * 100)}%).`
      );
    }
    if (official < 1) {
      errors.push('Expected at least 1 official item for balanced 80/20 coverage.');
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    stats: { total, community, official, communityRatio, sources }
  };
}

async function runCli() {
  const args = process.argv.slice(2);
  const allowV1 = args.includes('--allow-v1');
  const fileArg = args.find(arg => !arg.startsWith('--')) || 'extension/data/ai-news.json';
  const targetPath = resolve(process.cwd(), fileArg);

  const raw = await readFile(targetPath, 'utf8');
  const payload = JSON.parse(raw);
  const result = validateRadarPayload(payload, {
    allowV1,
    enforceRatio: !allowV1
  });

  console.log(
    `AI Radar validation (${fileArg}): total=${result.stats.total}, community=${result.stats.community}, official=${result.stats.official}, ratio=${Math.round(result.stats.communityRatio * 100)}%`
  );
  console.log(`Sources: ${JSON.stringify(result.stats.sources)}`);

  if (result.warnings.length) {
    for (const warning of result.warnings) {
      console.warn(`WARN: ${warning}`);
    }
  }

  if (!result.ok) {
    for (const error of result.errors) {
      console.error(`ERROR: ${error}`);
    }
    process.exitCode = 1;
  }
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  await runCli();
}

