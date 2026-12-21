export const AI_PROVIDERS = Object.freeze([
  {
    id: 'claude',
    label: 'Claude',
    shortLabel: 'CLAUDE',
    feedUrl: 'https://www.anthropic.com/news/rss.xml'
  },
  {
    id: 'google',
    label: 'Google',
    shortLabel: 'GEMINI',
    feedUrl: 'https://blog.google/technology/ai/rss/'
  },
  {
    id: 'meta',
    label: 'Meta AI',
    shortLabel: 'META',
    feedUrl: 'https://ai.meta.com/blog/rss/'
  },
  {
    id: 'xai',
    label: 'xAI',
    shortLabel: 'GROK',
    feedUrl: 'https://x.ai/blog/rss.xml'
  },
  {
    id: 'chatgpt',
    label: 'ChatGPT',
    shortLabel: 'OPENAI',
    feedUrl: 'https://openai.com/news/rss.xml'
  }
]);

export const AI_TOPICS = Object.freeze([
  { id: 'model', label: 'MODEL' },
  { id: 'dev', label: 'DEV/API' },
  { id: 'agent', label: 'AGENT' },
  { id: 'research', label: 'RESEARCH' }
]);

export const COMMUNITY_SOURCES = Object.freeze([
  { id: 'hn', label: 'Hacker News', shortLabel: 'HN' },
  { id: 'reddit', label: 'Reddit', shortLabel: 'REDDIT' },
  { id: 'youtube', label: 'YouTube', shortLabel: 'YOUTUBE' },
  { id: 'x', label: 'X / Twitter', shortLabel: 'X' },
  { id: 'devto', label: 'Dev.to', shortLabel: 'DEV.TO' },
  { id: 'github', label: 'GitHub', shortLabel: 'GITHUB' },
  { id: 'polymarket', label: 'Polymarket', shortLabel: 'POLYMARKET' },
  { id: 'community', label: 'Community', shortLabel: 'COMMUNITY' }
]);

export const DEFAULT_STATIC_FEED_URL =
  'https://raw.githubusercontent.com/vuanhtu1993/fresh-mind/main/extension/data/ai-news.json';

const PROVIDER_IDS = new Set(AI_PROVIDERS.map(provider => provider.id));
const COMMUNITY_SOURCE_IDS = new Set(COMMUNITY_SOURCES.map(source => source.id));
const TOPIC_IDS = new Set(AI_TOPICS.map(topic => topic.id));

const TOPIC_WHY = Object.freeze({
  model: 'New model capability or benchmark shift',
  dev: 'Direct impact on APIs, SDKs, or dev tooling',
  agent: 'Advances coding & autonomous agent workflows',
  research: 'Open-weights, architecture, or research signal'
});

const TOPIC_RULES = [
  {
    id: 'agent',
    pattern: /\b(agent|agentic|coding|code|swe-?bench|autonomous|workflow|ide|tool[- ]use|mcp|copilot)\b/i
  },
  {
    id: 'dev',
    pattern: /\b(api|sdk|developer|cli|pricing|function calling|json|token|latency|endpoint|release\s+v?\d)\b/i
  },
  {
    id: 'research',
    pattern: /\b(open[- ]weights?|open[- ]source|paper|research|quantiz|pytorch|executorch|safety|alignment|architecture|weights)\b/i
  },
  {
    id: 'model',
    pattern: /\b(model|claude|gemini|gpt|llama|grok|reasoning|multimodal|context window|benchmark|vision|voice|opus|sonnet|haiku)\b/i
  }
];

const HIGH_SIGNAL_RE = /\b(release|launch|introduc|announc|open[- ]weights?|api|sdk|benchmark|model|v\d+|update|availab)\b/i;
const LOW_SIGNAL_RE = /\b(partnership|event|summit|hiring|policy|podcast|interview|community spotlight)\b/i;

function stripTags(value) {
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

function safeTimestamp(value) {
  const parsed = Date.parse(String(value ?? ''));
  return Number.isFinite(parsed) ? new Date(parsed).toISOString() : '';
}

/**
 * Classifies an AI news item into a technical topic and assigns a relevance signalScore.
 */
export function classifyAndScoreNews(item) {
  const title = stripTags(item?.title);
  const summary = stripTags(item?.summary);
  const haystack = `${title} ${summary}`;

  let topic = TOPIC_IDS.has(item?.topic) ? item.topic : '';
  if (!topic) {
    const matched = TOPIC_RULES.find(rule => rule.pattern.test(haystack));
    topic = matched ? matched.id : 'model';
  }

  let signalScore = typeof item?.signalScore === 'number' && Number.isFinite(item.signalScore)
    ? item.signalScore
    : 50;

  if (typeof item?.signalScore !== 'number') {
    if (TOPIC_RULES.some(rule => rule.pattern.test(haystack))) signalScore += 25;
    if (HIGH_SIGNAL_RE.test(haystack)) signalScore += 15;
    if (LOW_SIGNAL_RE.test(haystack) && !HIGH_SIGNAL_RE.test(title)) signalScore -= 20;
    signalScore = Math.max(0, Math.min(100, signalScore));
  }

  const whyItMatters = stripTags(item?.whyItMatters) || TOPIC_WHY[topic] || TOPIC_WHY.model;
  return { topic, signalScore, whyItMatters };
}

/**
 * Normalizes raw news items (v1 array or v2 { version, items } envelope),
 * drops invalid/unknown entries, and sorts newest first.
 */
export function normalizeNewsItems(rawInput) {
  const rawItems = Array.isArray(rawInput) ? rawInput : rawInput?.items;
  if (!Array.isArray(rawItems)) return [];
  const seen = new Set();
  const normalized = [];

  for (const item of rawItems) {
    if (!item || typeof item !== 'object') continue;
    const rawProvider = String(item.provider ?? '').toLowerCase().trim();
    const rawSource = String(item.source ?? '').toLowerCase().trim();
    const rawSourceType = String(item.sourceType ?? '').toLowerCase().trim();

    let sourceType;
    let provider;
    let source;
    if (PROVIDER_IDS.has(rawProvider) && rawSourceType !== 'community') {
      sourceType = 'official';
      provider = rawProvider;
      source = PROVIDER_IDS.has(rawSource) ? rawSource : rawProvider;
    } else if (
      rawSourceType === 'community'
      || rawProvider === 'community'
      || COMMUNITY_SOURCE_IDS.has(rawSource)
      || COMMUNITY_SOURCE_IDS.has(rawProvider)
    ) {
      sourceType = 'community';
      provider = 'community';
      source = COMMUNITY_SOURCE_IDS.has(rawSource)
        ? rawSource
        : (COMMUNITY_SOURCE_IDS.has(rawProvider) ? rawProvider : 'community');
    } else {
      continue;
    }

    const title = stripTags(item.title);
    const url = String(item.url ?? '').trim();
    if (!title || !url.startsWith('https://')) continue;

    const id = String(item.id || `${source}:${url}`);
    if (seen.has(id)) continue;
    seen.add(id);

    const summary = stripTags(item.summary);
    const author = stripTags(item.author).slice(0, 80);
    const engagement = stripTags(item.engagement).slice(0, 80);
    const counterTake = stripTags(item.counterTake).slice(0, 280);
    const { topic, signalScore, whyItMatters } = classifyAndScoreNews({
      ...item,
      title,
      summary
    });

    normalized.push({
      id,
      sourceType,
      source,
      provider,
      author,
      engagement,
      title,
      summary,
      url,
      publishedAt: safeTimestamp(item.publishedAt),
      topic,
      signalScore,
      whyItMatters,
      counterTake
    });
  }

  return normalized.sort((a, b) => {
    const dateDiff = (b.publishedAt || '').localeCompare(a.publishedAt || '');
    if (dateDiff !== 0) return dateDiff;
    return (b.signalScore ?? 0) - (a.signalScore ?? 0);
  });
}

/**
 * Filters normalized AI news items by provider/sourceType ('all', 'community', 'official', or specific id).
 */
export function filterNewsByProvider(items, provider = 'all') {
  if (!Array.isArray(items)) return [];
  if (!provider || provider === 'all') return items;
  if (provider === 'community') {
    return items.filter(item => item.sourceType === 'community' || item.provider === 'community');
  }
  if (provider === 'official') {
    return items.filter(item => item.sourceType !== 'community' && item.provider !== 'community');
  }
  return items.filter(item => item.provider === provider || item.source === provider);
}

/**
 * Filters normalized AI news items by both provider and topic.
 */
export function filterNews(items, { provider = 'all', topic = 'all' } = {}) {
  return filterNewsByProvider(items, provider).filter(item => (
    !topic || topic === 'all' || item.topic === topic
  ));
}

function extractTag(block, tag) {
  const match = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'));
  return match ? stripTags(match[1]) : '';
}

function extractAtomLink(block) {
  const hrefMatch = block.match(/<link[^>]+href=["']([^"']+)["'][^>]*>/i);
  if (hrefMatch) return hrefMatch[1].trim();
  return extractTag(block, 'link');
}

/**
 * Parses RSS <item> or Atom <entry> XML into normalized AI news items without DOMParser.
 */
export function parseFeedXml(xmlText, provider) {
  if (typeof xmlText !== 'string' || !PROVIDER_IDS.has(provider)) return [];
  const blocks = [
    ...xmlText.matchAll(/<item\b[\s\S]*?<\/item>/gi),
    ...xmlText.matchAll(/<entry\b[\s\S]*?<\/entry>/gi)
  ].map(match => match[0]);

  const raw = blocks.map((block, index) => {
    const title = extractTag(block, 'title');
    const url = extractAtomLink(block);
    const summary = extractTag(block, 'description') || extractTag(block, 'summary');
    const publishedAt = extractTag(block, 'pubDate') || extractTag(block, 'published') || extractTag(block, 'updated');
    return {
      id: `${provider}:${url || index}`,
      provider,
      title,
      summary: summary.slice(0, 180),
      url,
      publishedAt
    };
  });

  return normalizeNewsItems(raw);
}

/**
 * Loads AI news strictly from local cache or packaged snapshot without external network calls.
 * Prefers packaged snapshot when cache is empty, older than snapshot.generatedAt, or lacks v2 community items.
 */
export async function loadLocalAiNews(storage, loadSnapshot) {
  let cached = null;
  try {
    const stored = await storage?.get?.('aiNewsCache');
    cached = stored?.aiNewsCache ?? null;
  } catch {
    cached = null;
  }

  let snapshotRaw = null;
  try {
    snapshotRaw = typeof loadSnapshot === 'function' ? await loadSnapshot() : null;
  } catch {
    snapshotRaw = null;
  }

  const snapshotItems = normalizeNewsItems(snapshotRaw);
  const snapshotGeneratedAt = safeTimestamp(snapshotRaw?.generatedAt) || null;
  const cachedItems = cached && Array.isArray(cached.items) ? normalizeNewsItems(cached.items) : [];
  const cachedUpdatedAt = safeTimestamp(cached?.updatedAt) || null;

  const shouldPreferSnapshot = snapshotItems.length > 0 && (
    cachedItems.length === 0
    || (snapshotGeneratedAt && (!cachedUpdatedAt || snapshotGeneratedAt > cachedUpdatedAt))
    || (snapshotItems.some(item => item.sourceType === 'community') && !cachedItems.some(item => item.sourceType === 'community'))
  );

  if (shouldPreferSnapshot) {
    return {
      items: snapshotItems,
      updatedAt: snapshotGeneratedAt,
      source: 'snapshot'
    };
  }

  return {
    items: cachedItems,
    updatedAt: cached?.updatedAt ?? null,
    source: cachedItems.length ? 'cache' : 'snapshot'
  };
}

/**
 * Manually syncs a custom agent feed URL or static JSON feed, falling back to RSS/Atom feeds.
 */
export async function syncAiNewsFeeds(
  storage,
  fetchImpl = fetch,
  loadSnapshot = null,
  staticFeedUrl = DEFAULT_STATIC_FEED_URL
) {
  const primaryUrl = (typeof staticFeedUrl === 'string' && staticFeedUrl.trim())
    ? staticFeedUrl.trim()
    : DEFAULT_STATIC_FEED_URL;
  const isCustomFeed = primaryUrl !== DEFAULT_STATIC_FEED_URL;

  let fetched = [];
  const candidateUrls = isCustomFeed
    ? [primaryUrl, DEFAULT_STATIC_FEED_URL]
    : [primaryUrl];

  for (const url of candidateUrls) {
    if (!url) continue;
    try {
      const response = await fetchImpl(url);
      if (response.ok) {
        const json = await response.json();
        fetched = normalizeNewsItems(json);
        if (fetched.length) break;
      }
    } catch {
      // Try next fallback URL or direct RSS feeds.
    }
  }

  if (!fetched.length) {
    const results = await Promise.allSettled(
      AI_PROVIDERS.map(async provider => {
        const response = await fetchImpl(provider.feedUrl);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const xml = await response.text();
        return parseFeedXml(xml, provider.id).slice(0, 5);
      })
    );

    fetched = results
      .filter(result => result.status === 'fulfilled')
      .flatMap(result => result.value);
  }

  if (!fetched.length) {
    throw new Error('No AI news feeds could be synced.');
  }

  const snapshotRaw = !isCustomFeed && typeof loadSnapshot === 'function'
    ? await loadSnapshot().catch(() => null)
    : null;
  const snapshotItems = normalizeNewsItems(snapshotRaw);
  const merged = normalizeNewsItems([...fetched, ...snapshotItems]).slice(0, 30);
  const updatedAt = new Date().toISOString();

  await storage?.set?.({
    aiNewsCache: { items: merged, updatedAt }
  });

  return { items: merged, updatedAt, source: 'cache' };
}
