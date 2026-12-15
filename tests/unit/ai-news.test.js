import { expect, it } from 'vitest';
import {
  AI_PROVIDERS,
  AI_TOPICS,
  classifyAndScoreNews,
  filterNews,
  filterNewsByProvider,
  loadLocalAiNews,
  normalizeNewsItems,
  parseFeedXml
} from '../../extension/lib/ai-news.js';

it('exposes the 5 major AI providers and 4 technical topics', () => {
  expect(AI_PROVIDERS.map(p => p.id)).toEqual(['claude', 'google', 'meta', 'xai', 'chatgpt']);
  expect(AI_TOPICS.map(t => t.id)).toEqual(['model', 'dev', 'agent', 'research']);
});

it('classifies topics, computes signalScore, and attaches whyItMatters', () => {
  const agentItem = classifyAndScoreNews({
    title: 'Claude coding agent workflow release on SWE-bench',
    summary: 'Improves autonomous tool-use reliability'
  });
  expect(agentItem.topic).toBe('agent');
  expect(agentItem.signalScore).toBeGreaterThanOrEqual(75);
  expect(agentItem.whyItMatters).toContain('agent');

  const prItem = classifyAndScoreNews({
    title: 'Annual company summit and partnership',
    summary: 'Join our community event'
  });
  expect(prItem.signalScore).toBeLessThan(50);
});

it('normalizes, sorts descending by publishedAt, and filters by provider and topic', () => {
  const items = normalizeNewsItems([
    { id: '1', provider: 'claude', title: 'Claude API SDK Update', url: 'https://anthropic.com/news/1', publishedAt: '2026-12-10T00:00:00Z' },
    { id: '2', provider: 'xai', title: 'Grok Model Release', url: 'https://x.ai/blog/2', publishedAt: '2026-12-12T00:00:00Z' },
    { id: 'bad', provider: 'unknown', title: 'Invalid', url: 'https://example.com' }
  ]);
  expect(items.map(i => i.id)).toEqual(['2', '1']);
  expect(filterNewsByProvider(items, 'claude').map(i => i.id)).toEqual(['1']);
  expect(filterNewsByProvider(items, 'all')).toHaveLength(2);
  expect(filterNews(items, { provider: 'all', topic: 'dev' }).map(i => i.id)).toEqual(['1']);
});

it('parses simple RSS/Atom XML items safely without DOMParser dependency', () => {
  const rss = `<rss><channel><item><title>Gemini 3 Release</title><link>https://blog.google/ai/gemini-3</link><pubDate>Mon, 14 Dec 2026 10:00:00 GMT</pubDate></item></channel></rss>`;
  const parsed = parseFeedXml(rss, 'google');
  expect(parsed).toHaveLength(1);
  expect(parsed[0]).toMatchObject({ provider: 'google', title: 'Gemini 3 Release', url: 'https://blog.google/ai/gemini-3' });
});

it('loads cached news first and falls back to local snapshot without external network', async () => {
  const emptyStorage = { get: async () => ({}) };
  const result = await loadLocalAiNews(emptyStorage, async () => [
    { id: 's1', provider: 'meta', title: 'Llama News', url: 'https://ai.meta.com/blog/llama', publishedAt: '2026-12-15T00:00:00Z' }
  ]);
  expect(result.source).toBe('snapshot');
  expect(result.items).toHaveLength(1);

  const cachedStorage = {
    get: async () => ({
      aiNewsCache: {
        updatedAt: '2026-12-15T09:00:00Z',
        items: [{ id: 'c1', provider: 'chatgpt', title: 'Cached', url: 'https://openai.com/news/c1', publishedAt: '2026-12-15T09:00:00Z' }]
      }
    })
  };
  const cachedResult = await loadLocalAiNews(cachedStorage, async () => []);
  expect(cachedResult.source).toBe('cache');
  expect(cachedResult.items[0].id).toBe('c1');
});
