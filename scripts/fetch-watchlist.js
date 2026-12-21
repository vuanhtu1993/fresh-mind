import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const DEFAULT_CONFIG_PATH = '.agents/skills/ai-radar/watchlist.json';
const DEFAULT_OUT_PATH = '/tmp/freshmind-ai-radar/watchlist-items.json';
const DEFAULT_TIMEOUT_MS = 12_000;
const DEFAULT_MAX_AGE_DAYS = 30;
const MS_PER_DAY = 86_400_000;

const STOPWORDS = new Set([
  'the', 'and', 'for', 'with', 'from', 'into', 'that', 'this', 'how', 'why',
  'what', 'new', 'using', 'release', 'update', 'announcing', 'introducing',
  'ai', 'llm', 'llms', 'model', 'models', 'via', 'over', 'more', 'about'
]);

function stripHtml(value) {
  return String(value ?? '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function safeIso(value) {
  const parsed = Date.parse(String(value ?? ''));
  return Number.isFinite(parsed) ? new Date(parsed).toISOString() : '';
}

/**
 * Strips common tracking query params and normalizes trailing slashes.
 */
export function canonicalizeUrl(rawUrl) {
  const parsed = new URL(String(rawUrl));
  for (const key of [...parsed.searchParams.keys()]) {
    if (key.startsWith('utm_') || key === 'ref' || key === 'fbclid') {
      parsed.searchParams.delete(key);
    }
  }
  if (parsed.pathname.length > 1 && parsed.pathname.endsWith('/')) {
    parsed.pathname = parsed.pathname.slice(0, -1);
  }
  parsed.hash = '';
  return parsed.toString();
}

/**
 * Requires https and either >= 2 path segments or >= 1 segment with query string.
 */
export function isSpecificPermalink(rawUrl) {
  try {
    const parsed = new URL(String(rawUrl));
    if (parsed.protocol !== 'https:') return false;
    const segments = parsed.pathname.split('/').filter(Boolean);
    return segments.length >= 2 || (segments.length >= 1 && parsed.search.length > 1);
  } catch {
    return false;
  }
}

function extractTag(block, tag) {
  const match = block.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i'));
  return match ? stripHtml(match[1]) : '';
}

function extractAtomLink(block) {
  const linkTags = [...block.matchAll(/<link\b([^>]*?)\/?\s*>/gi)].map(match => match[1]);
  let fallbackHref = '';

  for (const attrs of linkTags) {
    const hrefMatch = attrs.match(/\bhref=["']([^"']+)["']/i);
    if (!hrefMatch) continue;
    const href = hrefMatch[1].trim();
    const relMatch = attrs.match(/\brel=["']([^"']+)["']/i);
    const rel = relMatch ? relMatch[1].toLowerCase().trim() : '';

    // Atom feeds often include rel="self" alongside rel="alternate".
    if (rel === 'alternate') return href;
    if (rel !== 'self' && !fallbackHref) fallbackHref = href;
  }

  if (fallbackHref) return fallbackHref;
  return extractTag(block, 'link');
}

function isWithinMaxAge(isoDate, nowMs, maxAgeDays) {
  if (!isoDate) return true;
  const publishedMs = Date.parse(isoDate);
  if (!Number.isFinite(publishedMs)) return true;
  return (nowMs - publishedMs) <= (maxAgeDays * MS_PER_DAY);
}

/**
 * Parses RSS <item> or Atom <entry> XML into normalized watchlist candidate items.
 */
export function parseRssOrAtom(xmlText, entry, options = {}) {
  if (typeof xmlText !== 'string' || !xmlText.trim()) return [];
  const nowMs = options.now ? Date.parse(String(options.now)) : Date.now();
  const maxAgeDays = options.maxAgeDays ?? DEFAULT_MAX_AGE_DAYS;
  const maxItems = entry.maxItems ?? 4;

  const blocks = [
    ...xmlText.matchAll(/<item\b[\s\S]*?<\/item>/gi),
    ...xmlText.matchAll(/<entry\b[\s\S]*?<\/entry>/gi)
  ].map(match => match[0]);

  const seen = new Set();
  const items = [];

  for (const block of blocks) {
    const title = extractTag(block, 'title');
    const rawUrl = extractAtomLink(block);
    if (!title || !rawUrl) continue;

    let absoluteUrl;
    try {
      absoluteUrl = new URL(rawUrl, entry.url).toString();
    } catch {
      continue;
    }

    if (!isSpecificPermalink(absoluteUrl)) continue;
    const canonical = canonicalizeUrl(absoluteUrl);
    if (seen.has(canonical)) continue;

    const publishedAt = safeIso(
      extractTag(block, 'pubDate')
      || extractTag(block, 'published')
      || extractTag(block, 'updated')
    );
    if (!isWithinMaxAge(publishedAt, nowMs, maxAgeDays)) continue;

    const rawSummary = extractTag(block, 'description')
      || extractTag(block, 'summary')
      || extractTag(block, 'content');
    const summary = rawSummary.slice(0, 220);

    seen.add(canonical);
    items.push({
      id: `${entry.source}:${canonical}`,
      watchlistId: entry.id,
      category: entry.category || 'engineering-blog',
      sourceType: 'community',
      source: entry.source || 'community',
      provider: 'community',
      author: entry.author || entry.label || entry.id,
      engagement: '',
      title,
      summary,
      url: canonical,
      publishedAt
    });
  }

  return items
    .sort((a, b) => (b.publishedAt || '').localeCompare(a.publishedAt || ''))
    .slice(0, maxItems);
}

/**
 * Extracts article links from an HTML index page matching entry.pattern.
 */
export function parseHtmlLinks(html, entry, options = {}) {
  if (typeof html !== 'string' || !html.trim() || !entry.pattern) return [];
  const maxItems = entry.maxItems ?? 3;
  const pattern = new RegExp(entry.pattern, 'i');
  const nowIso = options.now ? safeIso(options.now) : '';
  const anchorRe = /<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;

  const seen = new Set();
  const items = [];

  for (const match of html.matchAll(anchorRe)) {
    const href = match[1];
    if (!pattern.test(href)) continue;

    let absoluteUrl;
    try {
      absoluteUrl = new URL(href, entry.url).toString();
    } catch {
      continue;
    }

    if (!isSpecificPermalink(absoluteUrl)) continue;
    const canonical = canonicalizeUrl(absoluteUrl);
    if (seen.has(canonical)) continue;

    const title = stripHtml(match[2]);
    if (title.length < 15 || title.length > 180) continue;

    seen.add(canonical);
    items.push({
      id: `${entry.source}:${canonical}`,
      watchlistId: entry.id,
      category: entry.category || 'engineering-blog',
      sourceType: 'community',
      source: entry.source || 'community',
      provider: 'community',
      author: entry.author || entry.label || entry.id,
      engagement: '',
      title,
      summary: '',
      url: canonical,
      publishedAt: nowIso
    });

    if (items.length >= maxItems) break;
  }

  return items;
}

/**
 * Parses Hugging Face /api/daily_papers JSON into watchlist candidate items.
 */
export function parseHfDailyPapers(data, entry, options = {}) {
  if (!Array.isArray(data)) return [];
  const nowMs = options.now ? Date.parse(String(options.now)) : Date.now();
  const maxAgeDays = options.maxAgeDays ?? DEFAULT_MAX_AGE_DAYS;
  const minUpvotes = entry.minUpvotes ?? 15;
  const maxItems = entry.maxItems ?? 4;

  const parsed = [];
  for (const row of data) {
    const paper = row?.paper ?? row;
    const paperId = String(paper?.id ?? '').trim();
    const title = stripHtml(paper?.title || row?.title);
    if (!paperId || !title) continue;

    const publishedAt = safeIso(row?.publishedAt || paper?.publishedAt);
    if (!isWithinMaxAge(publishedAt, nowMs, maxAgeDays)) continue;

    const upvotes = Number.isFinite(Number(paper?.upvotes))
      ? Number(paper.upvotes)
      : (Number.isFinite(Number(row?.upvotes)) ? Number(row.upvotes) : 0);
    const url = `https://huggingface.co/papers/${encodeURIComponent(paperId)}`;
    const summary = stripHtml(row?.summary || paper?.summary).slice(0, 220);

    parsed.push({
      upvotes,
      item: {
        id: `${entry.source || 'community'}:${url}`,
        watchlistId: entry.id,
        category: entry.category || 'hf-papers',
        sourceType: 'community',
        source: entry.source || 'community',
        provider: 'community',
        author: entry.author || 'Hugging Face Papers',
        engagement: `${upvotes} upvotes`,
        title,
        summary,
        url,
        publishedAt
      }
    });
  }

  const aboveThreshold = parsed
    .filter(row => row.upvotes >= minUpvotes)
    .sort((a, b) => b.upvotes - a.upvotes)
    .slice(0, maxItems);

  if (aboveThreshold.length) {
    return aboveThreshold.map(row => row.item);
  }

  return parsed
    .sort((a, b) => b.upvotes - a.upvotes)
    .slice(0, Math.min(3, maxItems))
    .map(row => row.item);
}

/**
 * Extracts significant lowercase alphanumeric tokens (>= 3 chars) for topic matching.
 */
export function tokenizeTitle(title) {
  const cleaned = String(title ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
  if (!cleaned) return new Set();

  const tokens = new Set();
  for (const token of cleaned.split(/\s+/)) {
    if (token.length < 3 || STOPWORDS.has(token)) continue;
    tokens.add(token);
  }
  return tokens;
}

function normalizeNominations(rawInput) {
  const list = Array.isArray(rawInput)
    ? rawInput
    : (Array.isArray(rawInput?.nominations)
      ? rawInput.nominations
      : (Array.isArray(rawInput?.items) ? rawInput.items : []));

  return list
    .map(nom => {
      if (!nom || typeof nom !== 'object') return null;
      const title = stripHtml(nom.name || nom.title || '');
      let url = '';
      if (nom.url && isSpecificPermalink(nom.url)) {
        try {
          url = canonicalizeUrl(nom.url);
        } catch {
          url = '';
        }
      }
      const sourceLabel = Array.isArray(nom.sources) && nom.sources.length
        ? `discover:${nom.sources.join('/')}`
        : (nom.source ? `discover:${nom.source}` : 'discover');
      const label = title ? `${sourceLabel} (${title})` : sourceLabel;
      return {
        label,
        title,
        url,
        tokens: tokenizeTitle(title)
      };
    })
    .filter(Boolean);
}

function hasTokenOverlap(tokensA, tokensB) {
  if (!tokensA.size || !tokensB.size) return false;
  let shared = 0;
  for (const token of tokensA) {
    if (tokensB.has(token)) shared += 1;
  }
  if (shared >= 3) return true;
  if (shared >= 2) {
    const union = tokensA.size + tokensB.size - shared;
    return (shared / union) >= 0.25;
  }
  return false;
}

/**
 * Cross-checks watchlist items against other distinct watchlist sources and discovery nominations.
 * Boosts signalScore by +8 per distinct corroborating source, capped at +15.
 */
export function corroborateSignals(watchlistItems, discoveryNominations = []) {
  const nominations = normalizeNominations(discoveryNominations);
  const prepared = watchlistItems.map(item => {
    let canonical = '';
    try {
      canonical = canonicalizeUrl(item.url);
    } catch {
      canonical = String(item.url ?? '');
    }
    return {
      item,
      canonical,
      tokens: tokenizeTitle(item.title)
    };
  });

  const enriched = prepared.map((entry, idx) => {
    const matches = new Set();

    for (let j = 0; j < prepared.length; j += 1) {
      if (idx === j) continue;
      const other = prepared[j];
      // Prevent self-corroboration from multiple posts by the same feed.
      if (other.item.watchlistId === entry.item.watchlistId) continue;
      const sameUrl = entry.canonical && other.canonical && entry.canonical === other.canonical;
      if (sameUrl || hasTokenOverlap(entry.tokens, other.tokens)) {
        matches.add(other.item.watchlistId || other.item.author);
      }
    }

    for (const nom of nominations) {
      const sameUrl = entry.canonical && nom.url && entry.canonical === nom.url;
      if (sameUrl || hasTokenOverlap(entry.tokens, nom.tokens)) {
        matches.add(nom.label);
      }
    }

    const corroboratedBy = [...matches];
    const corroborationCount = corroboratedBy.length;
    const corroborationBoost = Math.min(15, corroborationCount * 8);

    return {
      ...entry.item,
      corroboratedBy,
      corroborationCount,
      corroborationBoost
    };
  });

  const corroboratedTopics = enriched
    .filter(item => item.corroborationCount > 0)
    .sort((a, b) => b.corroborationCount - a.corroborationCount)
    .map(item => ({
      id: item.id,
      watchlistId: item.watchlistId,
      title: item.title,
      url: item.url,
      corroboratedBy: item.corroboratedBy,
      corroborationCount: item.corroborationCount,
      corroborationBoost: item.corroborationBoost
    }));

  return { items: enriched, corroboratedTopics };
}

async function fetchWithTimeout(fetchImpl, url, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl(url, {
      signal: controller.signal,
      headers: {
        'user-agent': 'FreshMind-Watchlist/0.1 (+https://github.com/vuanhtu1993/fresh-mind)',
        accept: 'application/atom+xml, application/rss+xml, application/xml, application/json, text/html;q=0.9'
      }
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} for ${url}`);
    }
    return response;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Fetches all configured watchlist sources in parallel with fault isolation,
 * deduplicates across sources, and runs cross-source corroboration.
 */
export async function fetchWatchlist(config, options = {}) {
  const fetchImpl = options.fetchImpl ?? fetch;
  const nowIso = options.now ? safeIso(options.now) : new Date().toISOString();
  const maxAgeDays = options.maxAgeDays ?? config?.defaultMaxAgeDays ?? DEFAULT_MAX_AGE_DAYS;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const sources = Array.isArray(config?.sources) ? config.sources : [];

  const results = await Promise.allSettled(
    sources.map(async entry => {
      const response = await fetchWithTimeout(fetchImpl, entry.url, timeoutMs);
      if (entry.type === 'hf_papers') {
        const json = await response.json();
        return { id: entry.id, items: parseHfDailyPapers(json, entry, { now: nowIso, maxAgeDays }) };
      }
      const text = await response.text();
      if (entry.type === 'html') {
        return { id: entry.id, items: parseHtmlLinks(text, entry, { now: nowIso }) };
      }
      return { id: entry.id, items: parseRssOrAtom(text, entry, { now: nowIso, maxAgeDays }) };
    })
  );

  const ok = [];
  const failed = [];
  const collected = [];

  results.forEach((result, idx) => {
    const entry = sources[idx];
    if (result.status === 'fulfilled') {
      ok.push(result.value.id);
      collected.push(...result.value.items);
    } else {
      failed.push({
        id: entry.id,
        url: entry.url,
        error: result.reason?.message || String(result.reason)
      });
    }
  });

  const seenUrls = new Set();
  const deduped = [];
  for (const item of collected) {
    const canonical = canonicalizeUrl(item.url);
    if (seenUrls.has(canonical)) continue;
    seenUrls.add(canonical);
    deduped.push(item);
  }

  const { items: corroborated, corroboratedTopics } = corroborateSignals(
    deduped,
    options.discoveryNominations ?? []
  );

  corroborated.sort((a, b) => {
    if (b.corroborationCount !== a.corroborationCount) {
      return b.corroborationCount - a.corroborationCount;
    }
    return (b.publishedAt || '').localeCompare(a.publishedAt || '');
  });

  return {
    generatedAt: nowIso,
    maxAgeDays,
    sourceStatus: { ok, failed },
    corroboratedTopics,
    items: corroborated
  };
}

function parseArgValue(args, prefix, fallback) {
  const found = args.find(arg => arg.startsWith(`${prefix}=`));
  return found ? found.slice(prefix.length + 1) : fallback;
}

async function runCli() {
  const args = process.argv.slice(2);
  const configPath = resolve(process.cwd(), parseArgValue(args, '--config', DEFAULT_CONFIG_PATH));
  const outPath = resolve(process.cwd(), parseArgValue(args, '--out', DEFAULT_OUT_PATH));
  const discoverFileArg = parseArgValue(args, '--discover-file', '');
  const daysRaw = parseArgValue(args, '--days', '');
  const maxAgeDays = daysRaw ? Number(daysRaw) : undefined;

  const config = JSON.parse(await readFile(configPath, 'utf8'));

  let discoveryNominations = [];
  if (discoverFileArg) {
    try {
      const rawDiscover = await readFile(resolve(process.cwd(), discoverFileArg), 'utf8');
      discoveryNominations = JSON.parse(rawDiscover);
    } catch {
      discoveryNominations = [];
    }
  }

  const payload = await fetchWatchlist(config, {
    maxAgeDays: Number.isFinite(maxAgeDays) && maxAgeDays > 0 ? maxAgeDays : undefined,
    discoveryNominations
  });

  await mkdir(dirname(outPath), { recursive: true });
  await writeFile(outPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');

  const totalSources = Array.isArray(config?.sources) ? config.sources.length : 0;
  console.log(
    `Watchlist fetched: ${payload.items.length} items from ${payload.sourceStatus.ok.length}/${totalSources} sources, ${payload.corroboratedTopics.length} corroborated`
  );
  if (payload.sourceStatus.failed.length) {
    for (const fail of payload.sourceStatus.failed) {
      console.warn(`[watchlist] failed ${fail.id} (${fail.url}): ${fail.error}`);
    }
  }
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  await runCli();
}

