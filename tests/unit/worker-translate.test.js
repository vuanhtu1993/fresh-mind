import { afterEach, expect, it, vi } from 'vitest';
import {
  CONTEXT_MENU_ID,
  DYNAMIC_SCRIPT_ID,
  handleCommand,
  handleContextMenuClick,
  handleTranslateMessage,
  isInjectableUrl,
  registerContextMenu,
  resetSettingsCache,
  syncDynamicContentScript
} from '../../extension/worker.js';

afterEach(() => {
  resetSettingsCache();
  delete globalThis.chrome;
});

it('returns structured translation payload and never writes to storage', async () => {
  const storageSet = vi.fn();
  const translate = vi.fn(async () => ({ translatedText: 'Xin chào', detectedSourceLang: 'en', cached: false }));
  const response = await handleTranslateMessage(
    { type: 'TRANSLATE_REQUEST', text: 'Hello' },
    {
      translator: { translate },
      dictionary: { lookup: async () => null },
      readSettings: async () => ({ translate: { enabled: true, targetLang: 'vi', provider: 'chrome-builtin', customEndpoint: '' } }),
      storage: { set: storageSet, get: vi.fn() }
    }
  );
  expect(response).toEqual({
    ok: true,
    result: {
      translatedText: 'Xin chào',
      detectedSourceLang: 'en',
      cached: false,
      source: 'translator',
      contextTranslation: ''
    }
  });
  expect(storageSet).not.toHaveBeenCalled();
});

it('translates contextSentence in parallel on TRANSLATE_REQUEST and falls back gracefully if context fails', async () => {
  const translate = vi.fn(async ({ text }) => {
    if (text === 'Calm') return { translatedText: 'Bình tĩnh', detectedSourceLang: 'en', cached: false };
    return { translatedText: 'Giữ bình tĩnh hôm nay.', detectedSourceLang: 'en', cached: false };
  });

  const response = await handleTranslateMessage(
    { type: 'TRANSLATE_REQUEST', text: 'Calm', contextSentence: 'Stay calm today.' },
    {
      translator: { translate },
      dictionary: { lookup: async () => null },
      readSettings: async () => ({ translate: { enabled: true, targetLang: 'vi', provider: 'chrome-builtin', customEndpoint: '' } })
    }
  );
  expect(response).toEqual({
    ok: true,
    result: {
      translatedText: 'Bình tĩnh',
      detectedSourceLang: 'en',
      cached: false,
      source: 'translator',
      contextTranslation: 'Giữ bình tĩnh hôm nay.'
    }
  });
  expect(translate).toHaveBeenCalledTimes(2);

  const partialTranslate = vi.fn(async ({ text }) => {
    if (text === 'Calm') return { translatedText: 'Bình tĩnh', detectedSourceLang: 'en', cached: false };
    throw new Error('Context failed');
  });
  const partialResponse = await handleTranslateMessage(
    { type: 'TRANSLATE_REQUEST', text: 'Calm', contextSentence: 'Stay calm today.' },
    {
      translator: { translate: partialTranslate },
      dictionary: { lookup: async () => null },
      readSettings: async () => ({ translate: { enabled: true, targetLang: 'vi', provider: 'chrome-builtin', customEndpoint: '' } })
    }
  );
  expect(partialResponse).toEqual({
    ok: true,
    result: {
      translatedText: 'Bình tĩnh',
      detectedSourceLang: 'en',
      cached: false,
      source: 'translator',
      contextTranslation: ''
    }
  });
});

it('skips TRANSLATE_PREWARM on custom-http and runs on chrome-builtin', async () => {
  const translate = vi.fn(async ({ text }) => ({ translatedText: `vi:${text}`, detectedSourceLang: 'en', cached: false }));
  const prewarm = vi.fn(async () => null);

  const skipped = await handleTranslateMessage(
    { type: 'TRANSLATE_PREWARM', text: 'Calm', contextSentence: 'Stay calm.' },
    {
      translator: { translate, prewarm },
      readSettings: async () => ({ translate: { enabled: true, targetLang: 'vi', provider: 'custom-http', customEndpoint: 'https://example.com' } })
    }
  );
  expect(skipped).toEqual({ ok: false, skipped: true });
  expect(translate).not.toHaveBeenCalled();
  expect(prewarm).not.toHaveBeenCalled();

  const warmedText = await handleTranslateMessage(
    { type: 'TRANSLATE_PREWARM', text: 'Calm', contextSentence: 'Stay calm.' },
    {
      translator: { translate, prewarm },
      readSettings: async () => ({ translate: { enabled: true, targetLang: 'vi', provider: 'chrome-builtin', customEndpoint: '' } })
    }
  );
  expect(warmedText).toEqual({ ok: true });
  expect(translate).toHaveBeenCalledTimes(2);

  const warmedPool = await handleTranslateMessage(
    { type: 'TRANSLATE_PREWARM', text: '' },
    {
      translator: { translate, prewarm },
      readSettings: async () => ({ translate: { enabled: true, targetLang: 'vi', provider: 'chrome-builtin', customEndpoint: '' } })
    }
  );
  expect(warmedPool).toEqual({ ok: true });
  expect(prewarm).toHaveBeenCalledWith({ targetLang: 'vi' });
});

it('caches settings in RAM across requests until resetSettingsCache is called', async () => {
  const storageGet = vi.fn(async () => ({
    settings: { translate: { enabled: true, targetLang: 'vi', provider: 'chrome-builtin', customEndpoint: '' } }
  }));
  globalThis.chrome = {
    i18n: { getUILanguage: () => 'en' },
    storage: { local: { get: storageGet, set: vi.fn() } }
  };
  const translate = vi.fn(async () => ({ translatedText: 'Xin chào', detectedSourceLang: 'en', cached: false }));

  await handleTranslateMessage({ type: 'TRANSLATE_REQUEST', text: 'Hello' }, { translator: { translate }, dictionary: { lookup: async () => null } });
  await handleTranslateMessage({ type: 'TRANSLATE_REQUEST', text: 'Hello' }, { translator: { translate }, dictionary: { lookup: async () => null } });
  expect(storageGet).toHaveBeenCalledTimes(1);

  resetSettingsCache();
  await handleTranslateMessage({ type: 'TRANSLATE_REQUEST', text: 'Hello' }, { translator: { translate }, dictionary: { lookup: async () => null } });
  expect(storageGet).toHaveBeenCalledTimes(2);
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

it('uses Tier-1 dictionary hit without calling translator for the word and survives BUILTIN_UNAVAILABLE on context', async () => {
  const dictHit = {
    lemma: 'running',
    ipa: '/ˈrʌn.ɪŋ/',
    primaryTranslation: 'đang chạy',
    senses: [{ pos: 'v', meanings: ['chạy', 'vận hành'] }]
  };
  const lookup = vi.fn(async () => dictHit);
  const translate = vi.fn(async () => {
    const err = new Error('Translator unavailable');
    err.code = 'BUILTIN_UNAVAILABLE';
    throw err;
  });

  const response = await handleTranslateMessage(
    { type: 'TRANSLATE_REQUEST', text: 'running', contextSentence: 'She is running fast.' },
    {
      dictionary: { lookup },
      translator: { translate },
      readSettings: async () => ({ translate: { enabled: true, targetLang: 'vi', provider: 'chrome-builtin', customEndpoint: '' } })
    }
  );

  expect(lookup).toHaveBeenCalledWith('running');
  // Called only once for contextSentence, never for the word itself
  expect(translate).toHaveBeenCalledTimes(1);
  expect(translate).toHaveBeenCalledWith(expect.objectContaining({ text: 'She is running fast.' }));
  expect(response).toEqual({
    ok: true,
    result: {
      translatedText: 'đang chạy',
      detectedSourceLang: 'en',
      cached: true,
      source: 'dictionary',
      lemma: 'running',
      ipa: '/ˈrʌn.ɪŋ/',
      senses: [{ pos: 'v', meanings: ['chạy', 'vận hành'] }],
      contextTranslation: ''
    }
  });
});

it('falls back to Tier-2 translator with source="translator" when Tier-1 dictionary misses', async () => {
  const lookup = vi.fn(async () => null);
  const translate = vi.fn(async () => ({
    translatedText: 'Từ hiếm',
    detectedSourceLang: 'en',
    cached: false
  }));

  const response = await handleTranslateMessage(
    { type: 'TRANSLATE_REQUEST', text: 'sesquipedalian' },
    {
      dictionary: { lookup },
      translator: { translate },
      readSettings: async () => ({ translate: { enabled: true, targetLang: 'vi', provider: 'chrome-builtin', customEndpoint: '' } })
    }
  );

  expect(lookup).toHaveBeenCalledWith('sesquipedalian');
  expect(translate).toHaveBeenCalledTimes(1);
  expect(response).toEqual({
    ok: true,
    result: {
      translatedText: 'Từ hiếm',
      detectedSourceLang: 'en',
      cached: false,
      source: 'translator',
      contextTranslation: ''
    }
  });
});

it('syncDynamicContentScript registers with persistAcrossSessions when selection-icon is enabled and permission granted', async () => {
  const scripting = {
    unregisterContentScripts: vi.fn(async () => {}),
    registerContentScripts: vi.fn(async () => {})
  };
  const res = await syncDynamicContentScript(
    { translate: { enabled: true, triggerMode: 'selection-icon' } },
    { scripting, permissionsContains: vi.fn(async () => true) }
  );
  expect(res).toEqual({ ok: true, registered: true });
  expect(scripting.unregisterContentScripts).toHaveBeenCalledWith({ ids: [DYNAMIC_SCRIPT_ID] });
  expect(scripting.registerContentScripts).toHaveBeenCalledWith([{
    id: DYNAMIC_SCRIPT_ID,
    matches: ['<all_urls>'],
    js: ['content-translate.js'],
    runAt: 'document_idle',
    persistAcrossSessions: true
  }]);
});

it('syncDynamicContentScript returns NO_PERMISSION and skips registration when <all_urls> is denied', async () => {
  const scripting = {
    unregisterContentScripts: vi.fn(async () => {}),
    registerContentScripts: vi.fn(async () => {})
  };
  const res = await syncDynamicContentScript(
    { translate: { enabled: true, triggerMode: 'selection-icon' } },
    { scripting, permissionsContains: vi.fn(async () => false) }
  );
  expect(res).toEqual({ ok: false, reason: 'NO_PERMISSION' });
  expect(scripting.registerContentScripts).not.toHaveBeenCalled();
});

it('syncDynamicContentScript unregisters when triggerMode is context-menu or translate is disabled', async () => {
  const scripting = {
    unregisterContentScripts: vi.fn(async () => {}),
    registerContentScripts: vi.fn(async () => {})
  };
  const res1 = await syncDynamicContentScript(
    { translate: { enabled: true, triggerMode: 'context-menu' } },
    { scripting }
  );
  const res2 = await syncDynamicContentScript(
    { translate: { enabled: false, triggerMode: 'selection-icon' } },
    { scripting }
  );
  expect(res1).toEqual({ ok: true, registered: false });
  expect(res2).toEqual({ ok: true, registered: false });
  expect(scripting.unregisterContentScripts).toHaveBeenCalledTimes(2);
  expect(scripting.registerContentScripts).not.toHaveBeenCalled();
});

it('syncDynamicContentScript with injectOpenTabs injects only http/https tabs and tolerates per-tab failures', async () => {
  const scripting = {
    unregisterContentScripts: vi.fn(async () => {}),
    registerContentScripts: vi.fn(async () => {})
  };
  const executeScript = vi.fn(async ({ target }) => {
    if (target.tabId === 2) throw new Error('Tab discarded');
  });
  const tabsQuery = vi.fn(async () => [
    { id: 1, url: 'https://example.com/article' },
    { id: 2, url: 'http://localhost:3000/docs' },
    { id: 3, url: 'chrome://extensions' }
  ]);
  const res = await syncDynamicContentScript(
    { translate: { enabled: true, triggerMode: 'selection-icon' } },
    {
      scripting,
      permissionsContains: vi.fn(async () => true),
      tabsQuery,
      executeScript,
      injectOpenTabs: true
    }
  );
  expect(res).toEqual({ ok: true, registered: true });
  expect(executeScript).toHaveBeenCalledTimes(2);
  expect(executeScript).toHaveBeenCalledWith({ target: { tabId: 1 }, files: ['content-translate.js'] });
  expect(executeScript).toHaveBeenCalledWith({ target: { tabId: 2 }, files: ['content-translate.js'] });
});

