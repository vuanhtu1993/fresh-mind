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

export const DEFAULT_STATIC_FEED_URL =
  'https://raw.githubusercontent.com/anhtus/FreshMind/main/extension/data/ai-news.json';

const PROVIDER_IDS = new Set(AI_PROVIDERS.map(provider => provider.id));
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
 * Normalizes raw news items, drops invalid/unknown-provider entries, and sorts newest first.
 */
export function normalizeNewsItems(rawItems) {
  if (!Array.isArray(rawItems)) return [];
  const seen = new Set();
  const normalized = [];

  for (const item of rawItems) {
    if (!item || typeof item !== 'object') continue;
    const provider = String(item.provider ?? '').toLowerCase();
    const title = stripTags(item.title);
    const url = String(item.url ?? '').trim();
    if (!PROVIDER_IDS.has(provider) || !title || !url.startsWith('https://')) continue;

    const id = String(item.id || `${provider}:${url}`);
    if (seen.has(id)) continue;
    seen.add(id);

    const summary = stripTags(item.summary);
    const { topic, signalScore, whyItMatters } = classifyAndScoreNews({
      ...item,
      title,
      summary
    });

    normalized.push({
      id,
      provider,
      title,
      summary,
      url,
      publishedAt: safeTimestamp(item.publishedAt),
      topic,
      signalScore,
      whyItMatters
    });
  }

  return normalized.sort((a, b) => {
    const dateDiff = (b.publishedAt || '').localeCompare(a.publishedAt || '');
    if (dateDiff !== 0) return dateDiff;
    return (b.signalScore ?? 0) - (a.signalScore ?? 0);
  });
}

/**
 * Filters normalized AI news items by provider id or returns all when provider is 'all'.
 */
export function filterNewsByProvider(items, provider = 'all') {
  if (!Array.isArray(items)) return [];
  if (!provider || provider === 'all') return items;
  return items.filter(item => item.provider === provider);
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
 */
export async function loadLocalAiNews(storage, loadSnapshot) {
  try {
    const stored = await storage?.get?.('aiNewsCache');
    const cached = stored?.aiNewsCache;
    if (cached && Array.isArray(cached.items) && cached.items.length) {
      return {
        items: normalizeNewsItems(cached.items),
        updatedAt: cached.updatedAt ?? null,
        source: 'cache'
      };
    }
  } catch {
    // Fall back to packaged snapshot if local storage read fails.
  }

  try {
    const snapshotItems = typeof loadSnapshot === 'function' ? await loadSnapshot() : [];
    return {
      items: normalizeNewsItems(snapshotItems),
      updatedAt: null,
      source: 'snapshot'
    };
  } catch {
    return { items: [], updatedAt: null, source: 'snapshot' };
  }
}

/**
 * Manually syncs static JSON feed (Option A) or falls back to RSS/Atom feeds when triggered by the user.
 */
export async function syncAiNewsFeeds(
  storage,
  fetchImpl = fetch,
  loadSnapshot = null,
  staticFeedUrl = DEFAULT_STATIC_FEED_URL
) {
  let fetched = [];

  if (staticFeedUrl) {
    try {
      const response = await fetchImpl(staticFeedUrl);
      if (response.ok) {
        const json = await response.json();
        fetched = normalizeNewsItems(Array.isArray(json) ? json : json?.items);
      }
    } catch {
      // Fall back to direct RSS feeds if static feed is unavailable.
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

  const snapshot = typeof loadSnapshot === 'function' ? await loadSnapshot().catch(() => []) : [];
  const merged = normalizeNewsItems([...fetched, ...snapshot]).slice(0, 30);
  const updatedAt = new Date().toISOString();

  await storage?.set?.({
    aiNewsCache: { items: merged, updatedAt }
  });

  return { items: merged, updatedAt, source: 'cache' };
}
