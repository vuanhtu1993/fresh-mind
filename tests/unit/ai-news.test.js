import { expect, it, vi } from 'vitest';
import {
  AI_PROVIDERS,
  AI_TOPICS,
  COMMUNITY_SOURCES,
  classifyAndScoreNews,
  filterNews,
  filterNewsByProvider,
  loadLocalAiNews,
  normalizeNewsItems,
  parseFeedXml,
  syncAiNewsFeeds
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

it('loadLocalAiNews prefers newer v2 snapshot over stale aiNewsCache', async () => {
  const staleStorage = {
    get: async () => ({
      aiNewsCache: {
        updatedAt: '2026-12-15T09:00:00Z',
        items: [
          {
            id: 'hn:old',
            sourceType: 'community',
            source: 'hn',
            provider: 'community',
            title: 'Stale cached community item',
            url: 'https://news.ycombinator.com/item?id=1',
            publishedAt: '2026-12-15T08:00:00Z'
          }
        ]
      }
    })
  };
  const newerSnapshot = async () => ({
    version: 2,
    generatedAt: '2026-12-18T16:50:00Z',
    items: [
      {
        id: 'hn:fresh',
        sourceType: 'community',
        source: 'hn',
        provider: 'community',
        title: 'Fresh snapshot community item',
        url: 'https://news.ycombinator.com/item?id=2',
        publishedAt: '2026-12-18T10:00:00Z'
      }
    ]
  });

  const result = await loadLocalAiNews(staleStorage, newerSnapshot);
  expect(result.source).toBe('snapshot');
  expect(result.updatedAt).toBe('2026-12-18T16:50:00.000Z');
  expect(result.items.map(i => i.id)).toEqual(['hn:fresh']);
});

it('loadLocalAiNews keeps aiNewsCache when cached.updatedAt is newer than snapshot.generatedAt', async () => {
  const freshStorage = {
    get: async () => ({
      aiNewsCache: {
        updatedAt: '2026-12-19T10:00:00Z',
        items: [
          {
            id: 'hn:cached-newer',
            sourceType: 'community',
            source: 'hn',
            provider: 'community',
            title: 'Newer cached community item',
            url: 'https://news.ycombinator.com/item?id=3',
            publishedAt: '2026-12-19T09:00:00Z'
          }
        ]
      }
    })
  };
  const olderSnapshot = async () => ({
    version: 2,
    generatedAt: '2026-12-18T16:50:00Z',
    items: [
      {
        id: 'hn:snapshot-older',
        sourceType: 'community',
        source: 'hn',
        provider: 'community',
        title: 'Older snapshot community item',
        url: 'https://news.ycombinator.com/item?id=4',
        publishedAt: '2026-12-18T10:00:00Z'
      }
    ]
  });

  const result = await loadLocalAiNews(freshStorage, olderSnapshot);
  expect(result.source).toBe('cache');
  expect(result.updatedAt).toBe('2026-12-19T10:00:00Z');
  expect(result.items.map(i => i.id)).toEqual(['hn:cached-newer']);
});

it('normalizes v2 agent envelope with community sources, author, engagement, counterTake and filters by community/official', () => {
  expect(COMMUNITY_SOURCES.map(s => s.id)).toContain('hn');
  const items = normalizeNewsItems({
    version: 2,
    generatedAt: '2026-12-18T12:00:00Z',
    items: [
      {
        id: 'hn:100',
        sourceType: 'community',
        source: 'hn',
        provider: 'community',
        author: 'simonw',
        engagement: '412 pts · 189 comments',
        topic: 'agent',
        title: 'Production coding agents post-mortem',
        whyItMatters: 'Context rot causes more failures than reasoning.',
        counterTake: 'Scoped sub-15m tasks still work well.',
        url: 'https://news.ycombinator.com/item?id=100',
        publishedAt: '2026-12-18T08:00:00Z',
        signalScore: 92
      },
      {
        id: 'claude:200',
        sourceType: 'official',
        source: 'claude',
        provider: 'claude',
        author: 'Anthropic',
        topic: 'dev',
        title: 'Prompt caching update',
        whyItMatters: 'Cuts repeated tool-schema cost.',
        url: 'https://www.anthropic.com/news/prompt-caching-update',
        publishedAt: '2026-12-18T06:00:00Z',
        signalScore: 84
      }
    ]
  });

  expect(items).toHaveLength(2);
  expect(items[0]).toMatchObject({
    id: 'hn:100',
    sourceType: 'community',
    source: 'hn',
    provider: 'community',
    author: 'simonw',
    engagement: '412 pts · 189 comments',
    counterTake: 'Scoped sub-15m tasks still work well.'
  });
  expect(filterNewsByProvider(items, 'community').map(i => i.id)).toEqual(['hn:100']);
  expect(filterNewsByProvider(items, 'official').map(i => i.id)).toEqual(['claude:200']);
  expect(filterNews(items, { provider: 'community', topic: 'agent' }).map(i => i.id)).toEqual(['hn:100']);
});

it('syncAiNewsFeeds fetches custom aha-mind-agent v2 endpoint cleanly without diluting with snapshot', async () => {
  const storageSet = vi.fn(async () => {});
  const fetchMock = vi.fn(async () => ({
    ok: true,
    json: async () => ({
      version: 2,
      generatedAt: '2026-12-18T12:00:00Z',
      items: [
        {
          id: 'reddit:abc',
          sourceType: 'community',
          source: 'reddit',
          provider: 'community',
          author: 'r/LocalLLaMA',
          engagement: '310 upvotes',
          topic: 'research',
          title: 'Quantized 70B benchmark reality check',
          whyItMatters: '4-bit AWQ holds up on coding tasks.',
          counterTake: 'Long-context recall drops noticeably past 32k.',
          url: 'https://www.reddit.com/r/LocalLLaMA/comments/abc',
          publishedAt: '2026-12-18T10:00:00Z',
          signalScore: 90
        }
      ]
    })
  }));
  const loadSnapshot = vi.fn(async () => [
    { id: 'old:1', provider: 'meta', title: 'Old Snapshot', url: 'https://ai.meta.com/blog/old', publishedAt: '2026-12-01T00:00:00Z' }
  ]);

  const res = await syncAiNewsFeeds(
    { set: storageSet },
    fetchMock,
    loadSnapshot,
    'https://aha-mind-agent.example.com/api/ai-radar/feed.json'
  );

  expect(fetchMock).toHaveBeenCalledWith('https://aha-mind-agent.example.com/api/ai-radar/feed.json');
  expect(res.items.map(i => i.id)).toEqual(['reddit:abc']);
  expect(loadSnapshot).not.toHaveBeenCalled();
  expect(storageSet).toHaveBeenCalledTimes(1);
});

it('syncAiNewsFeeds merges v2 snapshot envelope cleanly when syncing the default static feed', async () => {
  const storageSet = vi.fn(async () => {});
  const fetchMock = vi.fn(async () => ({
    ok: true,
    json: async () => ({
      version: 2,
      generatedAt: '2026-12-20T17:20:28Z',
      items: [
        {
          id: 'hn:999',
          sourceType: 'community',
          source: 'hn',
          provider: 'community',
          title: 'Remote v2 feed item',
          url: 'https://news.ycombinator.com/item?id=999',
          publishedAt: '2026-12-20T12:00:00Z',
          signalScore: 90
        }
      ]
    })
  }));
  const loadSnapshot = vi.fn(async () => ({
    version: 2,
    generatedAt: '2026-12-19T12:00:00Z',
    items: [
      {
        id: 'claude:snap-1',
        sourceType: 'official',
        source: 'claude',
        provider: 'claude',
        title: 'Local v2 snapshot item',
        url: 'https://www.anthropic.com/news/snap-1',
        publishedAt: '2026-12-19T10:00:00Z',
        signalScore: 80
      }
    ]
  }));

  const res = await syncAiNewsFeeds({ set: storageSet }, fetchMock, loadSnapshot);
  expect(res.items.map(i => i.id)).toEqual(['hn:999', 'claude:snap-1']);
  expect(loadSnapshot).toHaveBeenCalledTimes(1);
  expect(storageSet).toHaveBeenCalledTimes(1);
});
