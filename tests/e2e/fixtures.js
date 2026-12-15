import { chromium, expect, test as base } from '@playwright/test';
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const extensionRoot = fileURLToPath(new URL('../../extension/', import.meta.url));

export const searchOrigin = 'https://freshmind-search.test';
export const localMidnight = new Date('2030-06-10T17:00:00.000Z');
export const longText = 'Dừng lại một chút để nghe tiếng mưa, để biết lòng mình còn yên. '
  .repeat(6).slice(0, 299).trimEnd().padEnd(299, '…') + '.';

export const quotes = [
  {
    id: 'QT-0001', type: 'QUOTE', lang: 'en', text: 'Take one breath before the next step.',
    author: 'Test Author One', source: 'FreshMind E2E', license: 'CC0'
  },
  {
    id: 'QT-0002', type: 'QUOTE', lang: 'en', text: 'Leave a little room for quiet.',
    author: 'Test Author Two', source: 'FreshMind E2E', license: 'CC0'
  },
  {
    id: 'CD-0001', type: 'CA_DAO', lang: 'vi', text: 'Chậm chân qua bến, nghe chiều sang sông.',
    author: null, source: 'Test Folk Verse Source', license: 'CC0'
  },
  {
    id: 'TN-0001', type: 'TUC_NGU', lang: 'vi', text: 'Chậm một nhịp, rõ một đường.',
    author: null, source: 'Test Proverb Source', license: 'CC0'
  }
];

const releasePolicy = {
  datasetApproved: true,
  rotationScope: 'installation',
  bothMode: 'alternating',
  searchApproved: true,
  brandingApproved: true,
  licensingApproved: true
};

const releasedData = {
  release: JSON.stringify(quotes),
  long: JSON.stringify([{ ...quotes[2], text: longText }]),
  corrupt: '{invalid JSON'
};

export const test = base.extend({
  mode: ['release', { option: true }],

  context: async ({ mode }, use) => {
    const temp = await mkdtemp(join(tmpdir(), 'freshmind-e2e-'));
    let browserContext;
    try {
      let extension = extensionRoot;
      if (mode !== 'preview') {
        extension = join(temp, 'extension');
        await cp(extensionRoot, extension, { recursive: true });
        const manifestPath = join(extension, 'manifest.json');
        const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
        manifest.permissions = [...new Set([...manifest.permissions, 'search'])];
        await Promise.all([
          writeFile(manifestPath, JSON.stringify(manifest)),
          writeFile(
            join(extension, 'lib', 'release-policy.js'),
            `export const releasePolicy = Object.freeze(${JSON.stringify(releasePolicy)});\n`
          ),
          writeFile(join(extension, 'data', 'quotes.json'), releasedData[mode])
        ]);
      }

      const executablePath = process.env.CHROME_EXECUTABLE || undefined;
      browserContext = await chromium.launchPersistentContext(join(temp, 'profile'), {
        channel: 'chromium',
        executablePath,
        headless: true,
        locale: 'en-US',
        timezoneId: 'Asia/Ho_Chi_Minh',
        colorScheme: 'light',
        args: [
          `--disable-extensions-except=${extension}`,
          `--load-extension=${extension}`,
          // Point the fresh profile’s built-in Google search template at the intercepted test origin.
          `--google-base-url=${searchOrigin}/`
        ]
      });

      await use(browserContext);
    } finally {
      try {
        await browserContext?.close();
      } finally {
        await rm(temp, { recursive: true, force: true });
      }
    }
  },

  openNewTab: async ({ context }, use) => {
    const manifest = JSON.parse(await readFile(join(extensionRoot, 'manifest.json'), 'utf8'));
    const newTabPath = '/' + manifest.chrome_url_overrides.newtab;
    await use(async ({ now, pausedAt, viewport, reducedMotion } = {}) => {
      const page = await context.newPage();
      if (pausedAt) {
        await page.clock.install({ time: new Date(pausedAt.getTime() - 1_000) });
        await page.clock.pauseAt(pausedAt);
      } else if (now) {
        await page.clock.setFixedTime(now);
      }
      if (viewport) await page.setViewportSize(viewport);
      if (reducedMotion) await page.emulateMedia({ reducedMotion });

      await page.goto('chrome://newtab/');
      const url = new URL(page.url());
      expect(url.protocol, 'Chromium must allow loading the unpacked New Tab extension').toBe('chrome-extension:');
      expect(url.pathname).toBe(newTabPath);
      expect(await page.evaluate(() => chrome.runtime.id)).toBe(url.hostname);
      return page;
    });
  }
});

export { expect };
