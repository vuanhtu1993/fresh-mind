import { expect, it } from 'vitest';
import { validateRadarPayload } from '../../scripts/validate-radar-json.js';

function makeCommunityItem(idx, source = 'hn') {
  const url = source === 'hn'
    ? `https://news.ycombinator.com/item?id=${1000 + idx}`
    : `https://www.reddit.com/r/LocalLLaMA/comments/post${idx}/topic`;
  return {
    id: `${source}:${1000 + idx}`,
    sourceType: 'community',
    source,
    provider: 'community',
    author: `author_${idx}`,
    engagement: `${100 + idx} pts`,
    topic: 'agent',
    title: `Community insight ${idx}`,
    whyItMatters: 'Practical builder takeaway.',
    counterTake: 'Scoped trade-off note.',
    url,
    publishedAt: '2026-12-18T10:00:00Z',
    signalScore: 85
  };
}

function makeOfficialItem(idx, provider = 'claude') {
  return {
    id: `${provider}:https://example.com/news/${idx}`,
    sourceType: 'official',
    source: provider,
    provider,
    author: provider,
    topic: 'dev',
    title: `Official release ${idx}`,
    whyItMatters: 'API improvement for developers.',
    url: `https://example.com/news/${idx}`,
    publishedAt: '2026-12-18T08:00:00Z',
    signalScore: 80
  };
}

it('accepts a valid 80/20 v2 payload including HN query-string permalinks', () => {
  const payload = {
    version: 2,
    generatedAt: '2026-12-18T12:00:00Z',
    items: [
      ...Array.from({ length: 8 }, (_, i) => makeCommunityItem(i, i % 2 === 0 ? 'hn' : 'reddit')),
      makeOfficialItem(1, 'claude'),
      makeOfficialItem(2, 'google')
    ]
  };

  const res = validateRadarPayload(payload);
  expect(res.ok).toBe(true);
  expect(res.errors).toEqual([]);
  expect(res.stats).toEqual({
    total: 10,
    community: 8,
    official: 2,
    communityRatio: 0.8,
    sources: { hn: 4, reddit: 4, claude: 1, google: 1 }
  });
});

it('rejects duplicate URLs (ignoring utm params), missing whyItMatters, and broken 80/20 ratios', () => {
  const dupA = makeCommunityItem(1, 'reddit');
  const dupB = {
    ...makeCommunityItem(2, 'reddit'),
    url: `${dupA.url}?utm_source=twitter`
  };
  const missingWhy = { ...makeOfficialItem(3, 'meta'), whyItMatters: '   ' };

  const badPayload = {
    version: 2,
    generatedAt: '2026-12-18T12:00:00Z',
    items: [dupA, dupB, missingWhy, makeOfficialItem(4, 'claude'), makeOfficialItem(5, 'google')]
  };

  const res = validateRadarPayload(badPayload, { minItems: 1 });
  expect(res.ok).toBe(false);
  expect(res.errors.some(e => e.includes('Duplicate url'))).toBe(true);
  expect(res.errors.some(e => e.includes('missing whyItMatters'))).toBe(true);
  expect(res.errors.some(e => e.includes('outside target 80/20'))).toBe(true);
});
