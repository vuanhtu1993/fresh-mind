import { chromium } from 'playwright';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const extension = fileURLToPath(new URL('../extension/', import.meta.url));
const store = fileURLToPath(new URL('../docs/store/', import.meta.url));
const profile = await mkdtemp(join(tmpdir(), 'freshmind-screenshots-'));
let context;

try {
  context = await chromium.launchPersistentContext(profile, {
    channel: 'chromium',
    headless: true,
    viewport: { width: 1280, height: 800 },
    args: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`]
  });
  const page = await context.newPage();
  await page.goto('chrome://newtab/');
  await page.waitForFunction(() => performance.getEntriesByName('freshmind-signal-rendered').length);
  await page.evaluate(() => chrome.storage.local.set({ settings: { language: 'vi' } }));
  await page.reload();
  const [signal] = await page.evaluate(async () => (await fetch(chrome.runtime.getURL('data/quotes.json'))).json());
  await page.waitForFunction(text => document.querySelector('#quote-text').textContent === text, signal.text);
  await page.screenshot({ path: join(store, 'new-tab-preview.png') });
  const timing = await page.evaluate(() => ({
    firstContentfulPaintMs: performance.getEntriesByName('first-contentful-paint')[0]?.startTime,
    signalRenderedMs: performance.getEntriesByName('freshmind-signal-rendered')[0]?.startTime
  }));
  console.log('Local preview navigation:', timing);
  await page.locator('#calm-button').click();
  await page.screenshot({ path: join(store, 'calm-preview.png'), animations: 'disabled' });
} finally {
  await context?.close();
  await rm(profile, { recursive: true, force: true });
}
