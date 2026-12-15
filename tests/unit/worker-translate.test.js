import { expect, it, vi } from 'vitest';
import {
  CONTEXT_MENU_ID,
  handleCommand,
  handleContextMenuClick,
  handleTranslateMessage,
  isInjectableUrl,
  registerContextMenu
} from '../../extension/worker.js';

it('returns structured translation payload and never writes to storage', async () => {
  const storageSet = vi.fn();
  const translate = vi.fn(async () => ({ translatedText: 'Xin chào', detectedSourceLang: 'en', cached: false }));
  const response = await handleTranslateMessage(
    { type: 'TRANSLATE_REQUEST', text: 'Hello' },
    {
      translator: { translate },
      readSettings: async () => ({ translate: { enabled: true, targetLang: 'vi', provider: 'chrome-builtin', customEndpoint: '' } }),
      storage: { set: storageSet, get: vi.fn() }
    }
  );
  expect(response).toEqual({ ok: true, result: { translatedText: 'Xin chào', detectedSourceLang: 'en', cached: false } });
  expect(storageSet).not.toHaveBeenCalled();
});

it('persists vocabulary explicitly when VOCAB_SAVE is dispatched', async () => {
  const store = {};
  const storage = {
    async get(key) { return { [key]: store[key] }; },
    async set(patch) { Object.assign(store, patch); }
  };

  const saved = await handleTranslateMessage(
    {
      type: 'VOCAB_SAVE',
      entry: { word: 'Stillness', translation: 'Tĩnh tại', contextSentence: 'Find stillness today.' }
    },
    { storage, todayKey: '2026-12-15' }
  );
  expect(saved.ok).toBe(true);
  expect(saved.entry.id).toBe('stillness');

  const check = await handleTranslateMessage({ type: 'VOCAB_CHECK', word: 'stillness' }, { storage });
  expect(check).toEqual({ ok: true, saved: true });
});

it('injects content script and dispatches selection text on context menu click and Alt+T command', async () => {
  const executeScript = vi.fn(async () => {});
  const sendMessage = vi.fn(async () => {});

  const okMenu = await handleContextMenuClick(
    { menuItemId: CONTEXT_MENU_ID, selectionText: 'Mindfulness' },
    { id: 42, url: 'https://example.com/article' },
    { executeScript, sendMessage }
  );
  expect(okMenu).toBe(true);
  expect(executeScript).toHaveBeenCalledWith({ target: { tabId: 42 }, files: ['content-translate.js'] });
  expect(sendMessage).toHaveBeenCalledWith(42, { type: 'OPEN_TRANSLATE_POPOVER', text: 'Mindfulness' });

  const okCmd = await handleCommand(
    'translate-selection',
    { id: 42, url: 'https://example.com/article' },
    { executeScript, sendMessage }
  );
  expect(okCmd).toBe(true);
  expect(sendMessage).toHaveBeenCalledWith(42, { type: 'TRANSLATE_ACTIVE_SELECTION' });
});

it('skips non-injectable URLs and clears context menus before creating', async () => {
  expect(isInjectableUrl('https://example.com')).toBe(true);
  expect(isInjectableUrl('chrome://extensions')).toBe(false);

  const executeScript = vi.fn();
  const skipped = await handleContextMenuClick(
    { menuItemId: CONTEXT_MENU_ID, selectionText: 'Test' },
    { id: 1, url: 'chrome://settings' },
    { executeScript, sendMessage: vi.fn() }
  );
  expect(skipped).toBe(false);
  expect(executeScript).not.toHaveBeenCalled();

  const calls = [];
  registerContextMenu({
    removeAll(cb) {
      calls.push('removeAll');
      cb();
    },
    create(opts) {
      calls.push(`create:${opts.id}`);
    }
  });
  expect(calls).toEqual(['removeAll', `create:${CONTEXT_MENU_ID}`]);
});

