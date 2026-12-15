import AxeBuilder from '@axe-core/playwright';
import { readFile } from 'node:fs/promises';
import { expect, test } from './fixtures.js';

const articleOrigin = 'https://english-native.test';

test('Quick Web Translate: Shadow DOM popover, clamping, Escape, textarea guard, and zero auto-persistence', async ({
  context, openNewTab
}) => {
  const newtab = await openNewTab();
  await context.route(/^https?:/, async route => {
    if (new URL(route.request().url()).origin === articleOrigin) {
      await route.fulfill({
        contentType: 'text/html',
        body: `<!doctype html>
          <html>
            <head>
              <style>
                * { box-sizing: content-box; font-size: 10px; }
                body { margin: 0; font-family: serif; }
                .edge { position: fixed; right: 8px; bottom: 8px; font-size: 16px; }
              </style>
            </head>
            <body>
              <p class="edge">Learning English requires stillness and daily curiosity.</p>
              <textarea id="editor">Editable text</textarea>
            </body>
          </html>`
      });
    } else {
      await route.abort();
    }
  });

  const page = await context.newPage();
  await page.goto(`${articleOrigin}/article`);

  const contentScript = await readFile(
    new URL('../../extension/content-translate.js', import.meta.url),
    'utf8'
  );

  // Stub chrome.runtime.sendMessage and chrome.storage.local in the page context before injecting the Shadow DOM bundle.
  await page.evaluate(() => {
    window.__savedVocabCalls = [];
    window.chrome = window.chrome || {};
    window.chrome.i18n = { getMessage: key => key };
    window.chrome.storage = {
      local: {
        get: async () => ({ settings: { translate: { enabled: true, triggerMode: 'selection-icon' } } })
      }
    };
    const listeners = [];
    window.chrome.runtime = {
      onMessage: {
        addListener(fn) { listeners.push(fn); },
        removeListener() {}
      },
      async sendMessage(msg) {
        if (msg.type === 'TRANSLATE_REQUEST') {
          return { ok: true, result: { translatedText: 'Sự tĩnh tại', detectedSourceLang: 'en', cached: false } };
        }
        if (msg.type === 'VOCAB_CHECK') {
          return { ok: true, saved: false };
        }
        if (msg.type === 'VOCAB_SAVE') {
          window.__savedVocabCalls.push(msg.entry);
          return { ok: true, entry: msg.entry, total: 1, isNew: true };
        }
        return { ok: false };
      }
    };
    window.__dispatchTranslateMessage = msg => {
      for (const fn of listeners) fn(msg);
    };
  });

  await page.addScriptTag({ content: contentScript });

  // Selecting inside <textarea> must not spawn the selection trigger icon.
  await page.locator('#editor').click();
  await page.evaluate(() => {
    const textarea = document.getElementById('editor');
    textarea.focus();
    textarea.setSelectionRange(0, 8);
    textarea.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
  });
  await expect(page.locator('#freshmind-translate-root')).toBeAttached();
  const triggerCountInTextarea = await page.evaluate(() => (
    document.getElementById('freshmind-translate-root').shadowRoot.querySelectorAll('.fm-trigger').length
  ));
  expect(triggerCountInTextarea).toBe(0);

  // Select the word near the bottom-right edge and dispatch OPEN_TRANSLATE_POPOVER.
  await page.evaluate(() => {
    const p = document.querySelector('.edge');
    const range = document.createRange();
    const textNode = p.firstChild;
    const idx = textNode.textContent.indexOf('stillness');
    range.setStart(textNode, idx);
    range.setEnd(textNode, idx + 'stillness'.length);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
    window.__dispatchTranslateMessage({ type: 'OPEN_TRANSLATE_POPOVER', text: 'stillness' });
  });

  const popoverMetrics = await page.evaluate(() => {
    const root = document.getElementById('freshmind-translate-root');
    const popover = root.shadowRoot.querySelector('.fm-popover');
    const rect = popover.getBoundingClientRect();
    return {
      hasShadowRoot: Boolean(root.shadowRoot),
      text: popover.textContent,
      right: rect.right,
      bottom: rect.bottom,
      vw: window.innerWidth,
      vh: window.innerHeight
    };
  });

  expect(popoverMetrics.hasShadowRoot).toBe(true);
  expect(popoverMetrics.text).toContain('Sự tĩnh tại');
  expect(popoverMetrics.text).toContain('Learning English requires stillness and daily curiosity.');
  expect(popoverMetrics.right).toBeLessThanOrEqual(popoverMetrics.vw);
  expect(popoverMetrics.bottom).toBeLessThanOrEqual(popoverMetrics.vh);

  // Escape closes the popover.
  await page.keyboard.press('Escape');
  const openPopoversAfterEsc = await page.evaluate(() => (
    document.getElementById('freshmind-translate-root').shadowRoot.querySelectorAll('.fm-popover').length
  ));
  expect(openPopoversAfterEsc).toBe(0);

  // Verify zero auto-persistence: translating alone never wrote the word to chrome.storage.local.
  const storageSnapshot = await newtab.evaluate(() => chrome.storage.local.get(null));
  expect(JSON.stringify(storageSnapshot)).not.toContain('Sự tĩnh tại');
  expect(JSON.stringify(storageSnapshot)).not.toContain('stillness');
});

test('Vocabulary Learning Loop: save word, review on New Tab with Leitner, and manage in Vocab Dialog (WCAG AA)', async ({
  openNewTab
}) => {
  const page = await openNewTab();

  // Save a word via extension storage/vocab flow and reload New Tab.
  await page.evaluate(async () => {
    const today = new Date();
    const pad = n => String(n).padStart(2, '0');
    const todayKey = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
    await chrome.storage.local.set({
      vocab: [{
        id: 'serendipity',
        word: 'serendipity',
        translation: 'Sự tình cờ may mắn',
        contextSentence: 'Finding that article was pure serendipity.',
        sourceTitle: 'Native Blog',
        sourceUrl: 'https://example.com/blog',
        sourceLang: 'en',
        targetLang: 'vi',
        box: 1,
        nextReviewDate: todayKey,
        createdAt: today.toISOString(),
        reviewCount: 0
      }]
    });
  });

  const reviewTab = await openNewTab();
  const card = reviewTab.locator('#vocab-review-card');
  await expect(card).toBeVisible();
  await expect(reviewTab.locator('#vocab-current-word')).toHaveText('serendipity');
  await expect(reviewTab.locator('#vocab-due-badge')).toContainText('1');

  await reviewTab.locator('#vocab-reveal-btn').click();
  await expect(reviewTab.locator('#vocab-current-meaning')).toHaveText('Sự tình cờ may mắn');

  await reviewTab.locator('#vocab-remembered-btn').click();
  await expect(reviewTab.locator('#vocab-caught-up')).toBeVisible();

  const updatedVocab = await reviewTab.evaluate(async () => (await chrome.storage.local.get('vocab')).vocab);
  expect(updatedVocab[0].box).toBe(2);
  expect(updatedVocab[0].reviewCount).toBe(1);

  // Open Vocabulary Manager dialog from hamburger menu and verify axe WCAG AA compliance.
  await reviewTab.locator('#menu-toggle').click();
  await reviewTab.locator('#vocab-button').click();
  const dialog = reviewTab.locator('#vocab-dialog');
  await expect(dialog).toBeVisible();
  await expect(reviewTab.locator('#vocab-list li')).toHaveCount(1);

  const scan = await new AxeBuilder({ page: reviewTab })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(scan.violations).toEqual([]);

  // Delete the word and verify empty state.
  await dialog.locator('.vocab-delete-btn').click();
  await expect(reviewTab.locator('#vocab-list')).toHaveCount(0);
});

