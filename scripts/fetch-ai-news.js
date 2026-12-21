import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeNewsItems, parseFeedXml } from '../extension/lib/ai-news.js';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const OUTPUT_PATH = join(ROOT, 'extension/data/ai-news.json');
const TIMEOUT_MS = 12_000;

function isSpecificPermalink(urlString) {
  try {
    const url = new URL(urlString);
    const segments = url.pathname.split('/').filter(Boolean);
    return url.protocol === 'https:' && segments.length >= 2;
  } catch {
    return false;
  }
}

async function fetchText(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'user-agent': 'FreshMind-NewsBot/0.1 (+https://github.com/vuanhtu1993/fresh-mind)',
        accept: 'application/rss+xml, application/atom+xml, application/xml, text/html;q=0.9'
      }
    });
    if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
    return await response.text();
  } finally {
    clearTimeout(timer);
  }
}

function stripHtml(text) {
  return String(text ?? '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractHtmlArticles(html, baseUrl, pathPattern, provider) {
  const seen = new Set();
  const items = [];
  const anchorRe = /<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;

  for (const match of html.matchAll(anchorRe)) {
    const href = match[1];
    if (!pathPattern.test(href)) continue;

    let absoluteUrl;
    try {
      absoluteUrl = new URL(href, baseUrl).toString();
    } catch {
      continue;
    }

    if (!isSpecificPermalink(absoluteUrl) || seen.has(absoluteUrl)) continue;
    const rawTitle = stripHtml(match[2]);
    if (rawTitle.length < 18 || rawTitle.length > 180) continue;

    seen.add(absoluteUrl);
    items.push({
      id: `${provider}:${absoluteUrl}`,
      provider,
      title: rawTitle,
      summary: '',
      url: absoluteUrl,
      publishedAt: new Date().toISOString()
    });
  }

  return normalizeNewsItems(items);
}

async function fetchFromRss(url, provider) {
  const xml = await fetchText(url);
  return parseFeedXml(xml, provider).filter(item => isSpecificPermalink(item.url));
}

async function fetchProvider(provider, sources) {
  const collected = [];
  for (const source of sources) {
    try {
      const items = source.type === 'rss'
        ? await fetchFromRss(source.url, provider)
        : extractHtmlArticles(await fetchText(source.url), source.url, source.pattern, provider);
      collected.push(...items);
      if (collected.length >= 4) break;
    } catch (error) {
      console.warn(`[${provider}] skipped ${source.url}: ${error.message}`);
    }
  }
  return collected;
}

const PROVIDER_SOURCES = {
  google: [
    { type: 'rss', url: 'https://blog.google/technology/ai/rss/' },
    { type: 'rss', url: 'https://github.com/google-gemini/generative-ai-js/releases.atom' }
  ],
  chatgpt: [
    { type: 'rss', url: 'https://openai.com/news/rss.xml' },
    { type: 'rss', url: 'https://github.com/openai/openai-node/releases.atom' }
  ],
  claude: [
    { type: 'html', url: 'https://www.anthropic.com/news', pattern: /^\/news\/[a-z0-9-]+/i },
    { type: 'html', url: 'https://www.anthropic.com/engineering', pattern: /^\/engineering\/[a-z0-9-]+/i },
    { type: 'rss', url: 'https://github.com/anthropics/anthropic-sdk-typescript/releases.atom' }
  ],
  meta: [
    { type: 'html', url: 'https://ai.meta.com/blog/', pattern: /\/blog\/[a-z0-9-]+/i },
    { type: 'rss', url: 'https://github.com/meta-llama/llama-models/releases.atom' }
  ],
  xai: [
    { type: 'html', url: 'https://x.ai/news', pattern: /^\/news\/[a-z0-9-]+/i },
    { type: 'html', url: 'https://x.ai/blog', pattern: /^\/blog\/[a-z0-9-]+/i },
    { type: 'rss', url: 'https://github.com/xai-org/xai-sdk-python/releases.atom' },
    { type: 'rss', url: 'https://github.com/xai-org/grok-1/commits/main.atom' }
  ]
};

async function main() {
  let existing = [];
  try {
    existing = normalizeNewsItems(JSON.parse(await readFile(OUTPUT_PATH, 'utf8')))
      .filter(item => isSpecificPermalink(item.url));
  } catch {
    existing = [];
  }

  const perProvider = [];
  for (const [provider, sources] of Object.entries(PROVIDER_SOURCES)) {
    const fresh = await fetchProvider(provider, sources);
    const chosen = fresh.length
      ? fresh
      : existing.filter(item => item.provider === provider);
    perProvider.push(
      ...chosen
        .sort((a, b) => (b.signalScore - a.signalScore) || b.publishedAt.localeCompare(a.publishedAt))
        .slice(0, 3)
    );
    console.log(`[${provider}] selected ${Math.min(3, chosen.length)} articles`);
  }

  const finalItems = normalizeNewsItems(perProvider);
  if (!finalItems.length) {
    throw new Error('Failed to collect any valid AI news permalinks.');
  }

  await writeFile(OUTPUT_PATH, `${JSON.stringify(finalItems, null, 2)}\n`, 'utf8');
  console.log(`Wrote ${finalItems.length} curated articles to extension/data/ai-news.json`);
}

await main();
