import { describe, expect, it } from 'vitest';
import {
  corroborateSignals,
  fetchWatchlist,
  parseHfDailyPapers,
  parseHtmlLinks,
  parseRssOrAtom
} from '../../scripts/fetch-watchlist.js';

const NOW = '2026-12-20T00:00:00.000Z';

describe('fetch-watchlist parsers', () => {
  it('parses RSS items and Atom entries while stripping HTML/CDATA and filtering stale items', () => {
    const atomXml = `
      <feed xmlns="http://www.w3.org/2005/Atom">
        <entry>
          <title><![CDATA[MCP Tool Caching Guide &amp; Notes]]></title>
          <link rel="self" href="https://example.com/feed.xml" />
          <link rel="alternate" href="https://example.com/blog/mcp-caching?utm_source=rss" />
          <updated>2026-12-18T10:00:00Z</updated>
          <summary>&lt;p&gt;Practical caching benchmarks.&lt;/p&gt;</summary>
        </entry>
        <entry>
          <title>Old post outside window</title>
          <link rel="alternate" href="https://example.com/blog/old-post" />
          <published>2026-10-01T00:00:00Z</published>
        </entry>
        <entry>
          <title>Insecure link rejected</title>
          <link rel="alternate" href="http://example.com/blog/insecure" />
          <updated>2026-12-19T00:00:00Z</updated>
        </entry>
      </feed>
    `;

    const rssXml = `
      <rss><channel>
        <item>
          <title>Evaluating Coding Agents in Production</title>
          <link>https://example.org/posts/eval-agents/</link>
          <pubDate>Fri, 18 Dec 2026 08:00:00 GMT</pubDate>
          <description><![CDATA[<b>Real</b> failure modes.]]></description>
        </item>
      </channel></rss>
    `;

    const atomItems = parseRssOrAtom(
      atomXml,
      { id: 'simon', source: 'community', author: 'Simon', url: 'https://example.com/atom.xml', maxItems: 4 },
      { now: NOW, maxAgeDays: 30 }
    );
    expect(atomItems).toHaveLength(1);
    expect(atomItems[0].title).toBe('MCP Tool Caching Guide & Notes');
    expect(atomItems[0].url).toBe('https://example.com/blog/mcp-caching');
    expect(atomItems[0].summary).toBe('Practical caching benchmarks.');

    const rssItems = parseRssOrAtom(
      rssXml,
      { id: 'hamel', source: 'community', author: 'Hamel', url: 'https://example.org/index.xml', maxItems: 4 },
      { now: NOW, maxAgeDays: 30 }
    );
    expect(rssItems).toHaveLength(1);
    expect(rssItems[0].title).toBe('Evaluating Coding Agents in Production');
    expect(rssItems[0].url).toBe('https://example.org/posts/eval-agents');
    expect(rssItems[0].summary).toBe('Real failure modes.');
  });

  it('extracts matching HTML article links, resolves relative URLs, and dedupes', () => {
    const html = `
      <nav>
        <a href="/about">About</a>
        <a href="/engineering/effective-context-engineering">Effective context engineering for AI agents</a>
        <a href="/engineering/effective-context-engineering?ref=nav">Effective context engineering for AI agents</a>
        <a href="/engineering/short">Hi</a>
        <a href="/engineering/multi-agent-research">How we built our multi-agent research system</a>
      </nav>
    `;

    const items = parseHtmlLinks(
      html,
      {
        id: 'anthropic-eng',
        source: 'community',
        author: 'Anthropic Engineering',
        url: 'https://www.anthropic.com/engineering',
        pattern: '^/engineering/[a-z0-9-]+',
        maxItems: 3
      },
      { now: NOW }
    );

    expect(items).toHaveLength(2);
    expect(items[0].url).toBe('https://www.anthropic.com/engineering/effective-context-engineering');
    expect(items[1].url).toBe('https://www.anthropic.com/engineering/multi-agent-research');
  });

  it('parses HF daily papers with upvote threshold and falls back to top 3 when none qualify', () => {
    const papers = [
      {
        publishedAt: '2026-12-19T00:00:00Z',
        paper: { id: '2612.0001', title: 'Fast KV Cache Compression', upvotes: 42, summary: 'Cuts latency.' }
      },
      {
        publishedAt: '2026-12-18T00:00:00Z',
        paper: { id: '2612.0002', title: 'Small Paper Below Threshold', upvotes: 5, summary: 'Niche.' }
      }
    ];

    const filtered = parseHfDailyPapers(
      papers,
      { id: 'hf-papers', source: 'community', author: 'Hugging Face Papers', minUpvotes: 15, maxItems: 4 },
      { now: NOW, maxAgeDays: 30 }
    );
    expect(filtered).toHaveLength(1);
    expect(filtered[0].url).toBe('https://huggingface.co/papers/2612.0001');
    expect(filtered[0].engagement).toBe('42 upvotes');

    const fallback = parseHfDailyPapers(
      [{ publishedAt: '2026-12-19T00:00:00Z', paper: { id: '2612.0003', title: 'Only Low Paper', upvotes: 3 } }],
      { id: 'hf-papers', source: 'community', author: 'Hugging Face Papers', minUpvotes: 50, maxItems: 4 },
      { now: NOW, maxAgeDays: 30 }
    );
    expect(fallback).toHaveLength(1);
    expect(fallback[0].engagement).toBe('3 upvotes');
  });
});

describe('corroborateSignals', () => {
  it('boosts cross-source matches, prevents self-corroboration, and caps boost at +15', () => {
    const watchlistItems = [
      {
        id: 'github:https://github.com/vllm-project/vllm/releases/tag/v0.10',
        watchlistId: 'vllm',
        author: 'vllm-project/vllm',
        title: 'vLLM v0.10 speculative decoding kernel benchmarks',
        url: 'https://github.com/vllm-project/vllm/releases/tag/v0.10'
      },
      {
        id: 'github:https://github.com/vllm-project/vllm/releases/tag/v0.9',
        watchlistId: 'vllm',
        author: 'vllm-project/vllm',
        title: 'vLLM v0.9 speculative decoding kernel update',
        url: 'https://github.com/vllm-project/vllm/releases/tag/v0.9'
      },
      {
        id: 'community:https://simonwillison.net/2026/Dec/19/vllm-speculative/',
        watchlistId: 'simonwillison',
        author: 'Simon Willison',
        title: 'Testing vLLM speculative decoding kernel benchmarks locally',
        url: 'https://simonwillison.net/2026/Dec/19/vllm-speculative'
      },
      {
        id: 'community:https://example.com/posts/unique',
        watchlistId: 'hamel',
        author: 'Hamel',
        title: 'Database migration checklist for Postgres',
        url: 'https://example.com/posts/unique'
      }
    ];

    const nominations = {
      nominations: [
        { name: 'vLLM speculative decoding benchmarks', sources: ['hn', 'reddit'] },
        { name: 'Unique unrelated topic', url: 'https://other.example/foo/bar', sources: ['x'] }
      ]
    };

    const { items, corroboratedTopics } = corroborateSignals(watchlistItems, nominations);
    const vllmItem = items.find(item => item.id.endsWith('v0.10'));
    expect(vllmItem.corroboratedBy).toContain('simonwillison');
    expect(vllmItem.corroboratedBy).not.toContain('vllm');
    expect(vllmItem.corroborationCount).toBe(2);
    expect(vllmItem.corroborationBoost).toBe(15);

    const uniqueItem = items.find(item => item.watchlistId === 'hamel');
    expect(uniqueItem.corroborationCount).toBe(0);
    expect(uniqueItem.corroborationBoost).toBe(0);
    expect(corroboratedTopics.length).toBeGreaterThanOrEqual(2);
  });
});

describe('fetchWatchlist', () => {
  it('isolates failing sources and deduplicates identical canonical URLs across sources', async () => {
    const config = {
      defaultMaxAgeDays: 30,
      sources: [
        { id: 'feed-a', type: 'rss', source: 'community', url: 'https://a.example/feed.xml', maxItems: 4 },
        { id: 'feed-b', type: 'rss', source: 'github', url: 'https://b.example/feed.xml', maxItems: 4 },
        { id: 'broken', type: 'rss', source: 'community', url: 'https://broken.example/feed.xml', maxItems: 4 }
      ]
    };

    const sharedFeed = `
      <rss><channel>
        <item>
          <title>Shared MCP Server Spec Update</title>
          <link>https://shared.example/docs/mcp-spec?utm_source=a</link>
          <pubDate>Sat, 19 Dec 2026 12:00:00 GMT</pubDate>
        </item>
      </channel></rss>
    `;

    const fetchImpl = async url => {
      if (url.includes('broken.example')) {
        return { ok: false, status: 500, text: async () => 'err', json: async () => ({}) };
      }
      return { ok: true, status: 200, text: async () => sharedFeed, json: async () => ([]) };
    };

    const result = await fetchWatchlist(config, { fetchImpl, now: NOW });
    expect(result.sourceStatus.ok).toEqual(['feed-a', 'feed-b']);
    expect(result.sourceStatus.failed).toHaveLength(1);
    expect(result.sourceStatus.failed[0].id).toBe('broken');
    expect(result.items).toHaveLength(1);
    expect(result.items[0].url).toBe('https://shared.example/docs/mcp-spec');
  });
});

