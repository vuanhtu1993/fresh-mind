import AxeBuilder from '@axe-core/playwright';
import { readFile } from 'node:fs/promises';
import { expect, localMidnight, longText, quotes, searchOrigin, test } from './fixtures.js';

const quoteText = page => page.locator('#quote-text');
const localStorageState = page => page.evaluate(() => chrome.storage.local.get(null));
const beforeMidnight = new Date(localMidnight.getTime() - 5_000);
const afterMidnight = new Date(localMidnight.getTime() + 5_000);

async function openSettings(page) {
  await page.locator('#menu-toggle').click();
  await expect(page.locator('#nav-drawer')).toBeVisible();
  await page.locator('#settings-button').click();
  const dialog = page.locator('#settings-dialog');
  await expect(dialog).toBeVisible();
  return dialog;
}

async function blockExternalRequests(context) {
  const requests = [];
  await context.route(/^https?:/, async route => {
    requests.push(route.request().url());
    await route.abort();
  });
  return requests;
}

test.describe('Preview policy', () => {
  test.use({ mode: 'preview' });

  test('AC-01.1/2, NFR-02: shows the packaged signal offline and makes no external requests on load', async ({
    context, openNewTab
  }) => {
    const packaged = JSON.parse(await readFile(
      new URL('../../extension/data/quotes.json', import.meta.url), 'utf8'
    ));
    const typeLabels = {
      QUOTE: /Quotation|Danh ngôn/i,
      CA_DAO: /Vietnamese folk verse|Ca dao/i,
      TUC_NGU: /Vietnamese proverb|Tục ngữ/i
    };
    const requests = await blockExternalRequests(context);
    const setup = await openNewTab();
    const dialog = await openSettings(setup);
    await expect(dialog.locator('option[value="both"]:enabled')).toHaveCount(1);
    await expect(dialog.locator('#setting-search')).toBeDisabled();
    await dialog.locator('#setting-language').selectOption('vi');
    await dialog.locator('#settings-save').click();
    await expect(dialog).toBeHidden();

    await context.setOffline(true);
    const offline = await openNewTab();
    await expect(quoteText(offline)).toBeVisible();
    const renderedText = await quoteText(offline).innerText();
    const matched = packaged.find(entry => entry.lang === 'vi' && entry.text === renderedText);
    expect(matched).toBeDefined();
    await expect(offline.locator('#quote-attribution')).toBeVisible();
    await expect(offline.locator('#quote-attribution')).toHaveText(matched.author ?? matched.source);
    await expect(offline.locator('#quote-type')).toBeVisible();
    await expect(offline.locator('#quote-type')).toHaveText(typeLabels[matched.type]);
    await expect(offline.locator('#search-form')).toBeHidden();

    await context.setOffline(false);
    const online = await openNewTab();
    await expect(quoteText(online)).toHaveText(matched.text);
    expect(await online.evaluate(() => chrome.runtime.getManifest().permissions)).toEqual([
      'storage',
      'contextMenus',
      'activeTab',
      'scripting'
    ]);
    expect((await localStorageState(online)).installId).toBeUndefined();
    expect(requests).toEqual([]);
  });
});

test('AC-02.1/2, NFR-02: new tabs share a signal until local midnight, including offline', async ({
  context, openNewTab
}) => {
  const englishTexts = quotes.filter(quote => quote.lang === 'en').map(quote => quote.text);
  const requests = await blockExternalRequests(context);
  await context.setOffline(true);

  const first = await openNewTab({ now: beforeMidnight });
  await expect.poll(async () => englishTexts.includes(await quoteText(first).innerText())).toBe(true);
  await expect(first.locator('#today-date')).toHaveAttribute('datetime', '2030-06-10');
  const firstText = await quoteText(first).innerText();

  const sameDate = await openNewTab({ now: new Date(beforeMidnight.getTime() - 3_600_000) });
  await expect(quoteText(sameDate)).toHaveText(firstText);

  await context.setOffline(false);
  const nextDate = await openNewTab({ now: afterMidnight });
  await expect(quoteText(nextDate)).toHaveText(englishTexts.find(text => text !== firstText));
  await expect(nextDate.locator('#today-date')).toHaveAttribute('datetime', '2030-06-11');
  expect(requests).toEqual([]);
});

test('AC-06.1–3: validates sources and applies saved settings in a fresh tab', async ({ openNewTab }) => {
  const page = await openNewTab();
  const dialog = await openSettings(page);
  const source = value => dialog.locator(`input[type=checkbox][value="${value}"]`);
  const initialSettings = (await localStorageState(page)).settings;
  const browserLanguage = await page.evaluate(() => chrome.i18n.getUILanguage());
  await expect(dialog.locator('#setting-language')).toHaveValue(/^vi/i.test(browserLanguage) ? 'vi' : 'en');
  for (const value of ['QUOTE', 'CA_DAO', 'TUC_NGU']) {
    await expect(source(value)).toBeChecked();
    await source(value).uncheck();
  }
  await expect(dialog.locator('#settings-source-help')).toContainText(/change today|đổi câu/i);
  await dialog.locator('#settings-save').click();
  await expect(dialog.getByRole('alert')).toBeVisible();
  expect((await localStorageState(page)).settings).toEqual(initialSettings);

  await dialog.locator('#setting-language').selectOption('vi');
  await dialog.locator('#setting-theme').selectOption('dark');
  await dialog.locator('#setting-search').uncheck();
  await source('CA_DAO').check();
  await dialog.locator('#settings-save').click();
  await expect(dialog).toBeHidden();
  await expect.poll(async () => (await localStorageState(page)).settings).toEqual({
    language: 'vi',
    sources: ['CA_DAO'],
    theme: 'dark',
    showSearch: false,
    translate: {
      enabled: true,
      targetLang: 'vi',
      triggerMode: 'context-menu',
      provider: 'chrome-builtin',
      customEndpoint: ''
    },
    radar: {
      feedUrl: ''
    }
  });
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark');
  await expect(page.locator('#search-form')).toBeHidden();
  await expect(quoteText(page)).toHaveText(quotes.find(quote => quote.type === 'CA_DAO').text);

  const next = await openNewTab();
  const folkVerse = quotes.find(quote => quote.type === 'CA_DAO');
  await expect(quoteText(next)).toHaveText(folkVerse.text);
  await expect(next.locator('#quote-attribution')).toHaveText(folkVerse.source);
  await expect(next.locator('#quote-type')).toHaveText(/Vietnamese folk verse|Ca dao/i);
  await expect(next.locator('html')).toHaveCSS('color-scheme', 'dark');
  await expect(next.locator('#search-form')).toBeHidden();

  const restored = await openSettings(next);
  await expect(restored.locator('#setting-language')).toHaveValue('vi');
  await expect(restored.locator('#setting-theme')).toHaveValue('dark');
  await expect(restored.locator('#setting-search')).not.toBeChecked();
  await expect(restored.locator('fieldset.sources input[name="sources"]:checked')).toHaveCount(1);
  await expect(restored.locator('input[value="CA_DAO"]')).toBeChecked();
});

test('AC-03.1–3: Enter in the focused input invokes Chrome search without retaining the term', async ({
  context, openNewTab
}) => {
  const query = 'thở & focus e2e';
  const log = [];
  const calls = [];
  await context.route(/^https?:/, async route => {
    if (new URL(route.request().url()).origin === searchOrigin) {
      await route.fulfill({ contentType: 'text/plain', body: 'Local search destination reached' });
    } else {
      await route.abort();
    }
  });

  const page = await openNewTab();
  page.on('console', message => log.push(message.text()));
  await expect(page.locator('#search-input')).toBeFocused();
  await page.exposeFunction('observeFreshMindSearch', text => { calls.push(text); });
  // Observe the extension call while forwarding it to Chrome's real search API.
  await page.evaluate(() => {
    chrome.search.query = new Proxy(chrome.search.query, {
      apply(target, receiver, args) {
        void window.observeFreshMindSearch(args[0].text);
        return Reflect.apply(target, receiver, args);
      }
    });
  });

  await page.keyboard.insertText(query);
  await page.keyboard.press('Enter');
  await page.waitForURL(url => url.origin === searchOrigin && url.searchParams.get('q') === query);
  await expect(page.locator('body')).toContainText('Local search destination reached');
  await expect.poll(() => calls).toEqual([query]);
  expect(log.join('\n')).not.toContain(query);

  const next = await openNewTab();
  await expect(next.locator('#search-input')).toHaveValue('');
  const persisted = await next.evaluate(async () => ({
    extension: await chrome.storage.local.get(null),
    web: { ...window.localStorage }
  }));
  expect(JSON.stringify(persisted)).not.toContain(query);
});

test.describe('Long data fixture', () => {
  test.use({ mode: 'long' });

  test('AC-01.3: all 300 characters are rendered without clipping at 360px', async ({ openNewTab }) => {
    expect([...longText]).toHaveLength(300);
    const setup = await openNewTab();
    const dialog = await openSettings(setup);
    await dialog.locator('#setting-language').selectOption('vi');
    await dialog.locator('#settings-save').click();
    await expect(dialog).toBeHidden();

    const page = await openNewTab({ viewport: { width: 360, height: 640 } });
    await expect(quoteText(page)).toHaveText(longText);

    const layout = await quoteText(page).evaluate(element => {
      const range = document.createRange();
      range.selectNodeContents(element);
      const glyphLines = [...range.getClientRects()];
      const viewport = document.documentElement.clientWidth;
      let fullyRendered = glyphLines.every(line => line.left >= -1 && line.right <= viewport + 1);
      for (let node = element; node && node !== document.body; node = node.parentElement) {
        const bounds = node.getBoundingClientRect();
        const style = getComputedStyle(node);
        if (style.overflowX === 'hidden' || style.overflowX === 'clip') {
          fullyRendered &&= glyphLines.every(line => line.left >= bounds.left - 1 && line.right <= bounds.right + 1);
        }
        if (style.overflowY === 'hidden' || style.overflowY === 'clip') {
          fullyRendered &&= glyphLines.every(line => line.top >= bounds.top - 1 && line.bottom <= bounds.bottom + 1);
        }
      }
      return { lines: glyphLines.length, fullyRendered, horizontalOverflow: document.documentElement.scrollWidth > viewport };
    });

    expect(layout.lines).toBeGreaterThan(1);
    expect(layout.fullyRendered).toBe(true);
    expect(layout.horizontalOverflow).toBe(false);
  });
});

test.describe('Invalid data fixture', () => {
  test.use({ mode: 'corrupt' });

  test('NFR-07: corrupt packaged JSON falls back while the extension is offline', async ({ context, openNewTab }) => {
    await context.setOffline(true);
    const page = await openNewTab();
    await expect.poll(() => page.evaluate(() =>
      performance.getEntriesByName('freshmind-signal-rendered').length
    )).toBeGreaterThan(0);
    await expect(quoteText(page)).toBeVisible();
    await expect(quoteText(page)).toHaveText('Take a moment to notice where you are.');
    await expect(page.locator('#quote-attribution')).toHaveText('FreshMind');
    await expect(page.locator('#quote-type')).toHaveText('Reflection');
  });
});

test('AC-04.1–4: pause follows the breath cycle, can be canceled and completes after 60 seconds', async ({
  openNewTab
}) => {
  const midday = new Date('2030-06-10T05:00:00.000Z');
  const page = await openNewTab({ pausedAt: midday, reducedMotion: 'reduce' });
  const start = page.locator('#calm-button');
  const countdown = page.locator('#calm-countdown');
  const breath = page.locator('#breath-label');
  const done = page.locator('#calm-done');

  await start.click();
  await expect(countdown).toHaveText('1:00');
  await expect(breath).toHaveText('Breathe in');
  await expect(page.locator('#breath-circle')).toBeVisible();
  await expect(page.locator('#breath-circle')).toHaveCSS('animation-name', 'none');
  await expect(quoteText(page)).toBeVisible();
  await expect(page.locator('#search-form')).toBeHidden();
  await expect(page.locator('#settings-button')).toBeHidden();

  await page.keyboard.press('Escape');
  await expect(countdown).toBeHidden();
  await expect(done).toBeHidden();
  expect((await localStorageState(page)).calmDone).toBeUndefined();

  await start.click();
  await page.locator('#calm-exit').click();
  await expect(countdown).toBeHidden();
  await expect(done).toBeHidden();
  expect((await localStorageState(page)).calmDone).toBeUndefined();

  await start.click();
  await page.clock.runFor(4_000);
  await expect(breath).toHaveText('Breathe out');
  await expect(countdown).toHaveText('0:56');
  await page.clock.runFor(6_000);
  await expect(breath).toHaveText('Breathe in');
  await page.clock.runFor(49_000);
  await expect(countdown).toHaveText('0:01');
  await expect(done).toBeHidden();
  await page.clock.runFor(1_000);

  await expect(countdown).toBeHidden();
  await expect(page.locator('#search-form')).toBeVisible();
  await expect(done).toBeVisible();
  await expect(done).toContainText('You took a pause today');

  await expect.poll(async () => (await localStorageState(page)).calmDone).toBe('2030-06-10');
  const next = await openNewTab({ now: midday });
  await expect(next.locator('#calm-done')).toBeVisible();
});

test('NFR-05: New Tab, hamburger drawer, and settings dialog pass axe with keyboard access', async ({ openNewTab }) => {
  const page = await openNewTab();
  await expect(page.locator('#search-input')).toBeFocused();
  const scan = () => new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();

  expect((await scan()).violations).toEqual([]);

  const menuToggle = page.locator('#menu-toggle');
  // Continue from the natural tab order without directly focusing the hamburger button.
  for (let index = 0; index < 15 && !(await menuToggle.evaluate(node => node === document.activeElement)); index++) {
    await page.keyboard.press('Tab');
  }
  await expect(menuToggle).toBeFocused();
  await page.keyboard.press('Enter');

  const drawer = page.locator('#nav-drawer');
  await expect(drawer).toBeVisible();
  expect((await scan()).violations).toEqual([]);

  const settings = page.locator('#settings-button');
  await settings.focus();
  await page.keyboard.press('Enter');

  const dialog = page.locator('#settings-dialog');
  await expect(dialog).toBeVisible();
  expect((await scan()).violations).toEqual([]);

  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

test('AC-05.1 and AC-07.1: copies the visible signal and lists the previous day', async ({ openNewTab }) => {
  const first = await openNewTab({ now: beforeMidnight });
  await expect.poll(async () => (await localStorageState(first)).dailySignal?.date).toBe('2030-06-10');
  const text = await quoteText(first).textContent();
  const attribution = await first.locator('#quote-attribution').textContent();
  await first.evaluate(() => {
    const writeText = navigator.clipboard.writeText.bind(navigator.clipboard);
    navigator.clipboard.writeText = value => {
      window.copiedValue = value;
      return writeText(value);
    };
  });
  await first.locator('#copy-button').click();
  await expect(first.locator('#toast')).toHaveText(/Quote copied|Đã sao chép|Copied/i);
  expect(await first.evaluate(() => window.copiedValue)).toBe(`"${text}" — ${attribution}`);

  const next = await openNewTab({ now: afterMidnight });
  await expect.poll(async () => (await localStorageState(next)).dailySignal?.date).toBe('2030-06-11');
  await next.locator('#menu-toggle').click();
  await next.locator('#history-button').click();
  const history = next.locator('#history-list li');
  await expect(history).toHaveCount(1);
  await expect(history.first()).toContainText(text);
});

test('Next quote button advances quotes and Both languages alternates vi/en', async ({ openNewTab }) => {
  const page = await openNewTab({ now: beforeMidnight });
  const firstText = await quoteText(page).innerText();

  await page.locator('#next-quote-button').click();
  await expect(quoteText(page)).not.toHaveText(firstText);

  const dialog = await openSettings(page);
  await dialog.locator('#setting-language').selectOption('both');
  await dialog.locator('#settings-save').click();
  await expect(dialog).toBeHidden();

  const lang0 = await quoteText(page).getAttribute('lang');
  await page.locator('#next-quote-button').click();
  const lang1 = await quoteText(page).getAttribute('lang');
  expect(new Set([lang0, lang1])).toEqual(new Set(['vi', 'en']));
});

test('Zero-Chrome Pixel UI & AI News Radar renders v2 snapshot with permalinks offline and filters cleanly', async ({
  context, openNewTab
}) => {
  const snapshot = JSON.parse(await readFile(new URL('../../extension/data/ai-news.json', import.meta.url), 'utf8'));
  const expectedCount = snapshot.items.length;
  expect(expectedCount).toBeGreaterThanOrEqual(10);

  const requests = await blockExternalRequests(context);
  const page = await openNewTab();

  await expect(page.locator('.masthead')).toHaveCount(0);
  await expect(page.locator('#ai-news-feed')).toBeVisible();
  const items = page.locator('.ai-news-item');
  await expect(items).toHaveCount(expectedCount);

  const communityCount = await page.locator('.ai-news-item[data-source-type="community"]').count();
  const officialCount = await page.locator('.ai-news-item[data-source-type="official"]').count();
  expect(communityCount).toBeGreaterThan(0);
  expect(officialCount).toBeGreaterThan(0);
  expect(communityCount + officialCount).toBe(expectedCount);

  const hrefs = await page.locator('.ai-news-link').evaluateAll(links => links.map(a => a.getAttribute('href')));
  for (const href of hrefs) {
    const parsed = new URL(href);
    expect(parsed.protocol).toBe('https:');
    expect(parsed.hostname.length).toBeGreaterThan(0);
  }
  await expect(page.locator('.ai-news-why')).toHaveCount(expectedCount);
  await expect(page.locator('.ai-topic-tag')).toHaveCount(expectedCount);

  await page.locator('.ai-chip[data-provider="community"]').click();
  await expect(items).toHaveCount(communityCount);
  await expect(page.locator('.ai-news-item[data-source-type="official"]')).toHaveCount(0);

  await page.locator('.ai-chip[data-provider="official"]').click();
  await expect(items).toHaveCount(officialCount);
  await expect(page.locator('.ai-news-item[data-source-type="community"]')).toHaveCount(0);

  await page.locator('.ai-chip[data-provider="claude"]').click();
  const claudeCount = await items.count();
  expect(claudeCount).toBeGreaterThan(0);
  await expect(page.locator('.ai-news-item[data-provider="claude"]')).toHaveCount(claudeCount);
  await expect(page.locator('.ai-news-item[data-provider="google"]')).toHaveCount(0);

  await page.locator('.ai-chip[data-provider="all"]').click();
  await expect(items).toHaveCount(expectedCount);
  expect(requests).toEqual([]);
});

test('AI Radar v2 syncs custom aha-mind-agent endpoint, renders Community/Official with counter-take, and passes WCAG AA', async ({
  context, openNewTab
}) => {
  const agentFeedUrl = 'https://aha-mind-agent.test/api/ai-radar/feed.json';
  await context.route(/^https?:/, async route => {
    if (route.request().url() === agentFeedUrl) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: { 'access-control-allow-origin': '*' },
        body: JSON.stringify({
          version: 2,
          generatedAt: '2026-12-18T12:00:00Z',
          items: [
            {
              id: 'hn:424242',
              sourceType: 'community',
              source: 'hn',
              provider: 'community',
              author: 'simonw',
              engagement: '412 pts · 189 comments',
              topic: 'agent',
              title: 'Coding agents in production post-mortem',
              whyItMatters: 'Context rot is the primary failure mode.',
              counterTake: 'Scoped sub-15m tasks still work well.',
              url: 'https://news.ycombinator.com/item?id=424242',
              publishedAt: '2026-12-18T08:30:00Z',
              signalScore: 92
            },
            {
              id: 'reddit:999',
              sourceType: 'community',
              source: 'reddit',
              provider: 'community',
              author: 'r/LocalLLaMA',
              engagement: '310 upvotes',
              topic: 'research',
              title: 'Open-weights quantization field report',
              whyItMatters: '4-bit AWQ holds up on coding tasks.',
              url: 'https://www.reddit.com/r/LocalLLaMA/comments/999/report',
              publishedAt: '2026-12-18T07:30:00Z',
              signalScore: 88
            },
            {
              id: 'claude:101',
              sourceType: 'official',
              source: 'claude',
              provider: 'claude',
              author: 'Anthropic',
              topic: 'dev',
              title: 'Prompt caching for tool definitions',
              whyItMatters: 'Reduces input token cost on multi-turn agents.',
              url: 'https://www.anthropic.com/news/prompt-caching-tools',
              publishedAt: '2026-12-18T06:00:00Z',
              signalScore: 84
            }
          ]
        })
      });
    } else {
      await route.abort();
    }
  });

  const page = await openNewTab();
  await page.locator('#menu-toggle').click();
  await page.locator('#settings-button').click();
  await page.locator('#setting-radar-feed-url').fill(agentFeedUrl);
  await page.locator('#settings-save').click();
  await expect(page.locator('#settings-dialog')).toBeHidden();

  await page.locator('#ai-news-sync').click();
  await expect(page.locator('.ai-news-item')).toHaveCount(3);
  await expect(page.locator('.ai-news-meta-line').first()).toContainText('simonw · 412 pts · 189 comments');
  await expect(page.locator('.ai-news-counter')).toHaveCount(1);
  await expect(page.locator('.ai-news-counter')).toContainText('Scoped sub-15m tasks still work well.');

  await page.locator('.ai-chip[data-provider="community"]').click();
  await expect(page.locator('.ai-news-item')).toHaveCount(2);

  await page.locator('.ai-chip[data-provider="official"]').click();
  await expect(page.locator('.ai-news-item')).toHaveCount(1);

  await page.locator('.ai-chip[data-provider="all"]').click();
  await expect(page.locator('.ai-news-item')).toHaveCount(3);

  const scan = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(scan.violations).toEqual([]);
});
