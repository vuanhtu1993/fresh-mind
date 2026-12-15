import { localDateKey } from './lib/daily.js';
import { releasePolicy } from './lib/release-policy.js';
import { initializeInstallation, readPreferences } from './lib/storage.js';
import { createTranslatorService } from './lib/translator.js';
import { normalizeWordKey, readVocab, saveVocabItem } from './lib/vocab.js';

export const CONTEXT_MENU_ID = 'freshmind-translate-selection';
export const DYNAMIC_SCRIPT_ID = 'freshmind-translate';

const defaultTranslator = createTranslatorService();

/**
 * Checks whether a tab URL can safely receive injected content scripts.
 */
export function isInjectableUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl) return false;
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Registers the selection context menu idempotently by clearing existing entries first.
 */
export function registerContextMenu(contextMenus, i18n = globalThis.chrome?.i18n) {
  if (!contextMenus) return;
  const title = i18n?.getMessage?.('contextMenuTranslate') || 'Translate & Learn with FreshMind';
  const createMenu = () => {
    contextMenus.create({
      id: CONTEXT_MENU_ID,
      title,
      contexts: ['selection']
    });
  };
  if (typeof contextMenus.removeAll === 'function') {
    contextMenus.removeAll(createMenu);
  } else {
    createMenu();
  }
}

async function injectAndDispatch(tab, payload, deps = {}) {
  if (!tab?.id) return false;
  if (typeof tab.url === 'string' && !isInjectableUrl(tab.url)) return false;

  const executeScript = deps.executeScript
    ?? (opts => chrome.scripting.executeScript(opts));
  const sendMessage = deps.sendMessage
    ?? ((tabId, msg) => chrome.tabs.sendMessage(tabId, msg));

  try {
    await executeScript({ target: { tabId: tab.id }, files: ['content-translate.js'] });
    await sendMessage(tab.id, payload);
    return true;
  } catch {
    return false;
  }
}

/**
 * Handles right-click "Translate & Learn with FreshMind" context menu clicks.
 */
export async function handleContextMenuClick(info, tab, deps = {}) {
  if (info?.menuItemId !== CONTEXT_MENU_ID) return false;
  const text = typeof info.selectionText === 'string' ? info.selectionText.trim() : '';
  if (!text) return false;
  return injectAndDispatch(tab, { type: 'OPEN_TRANSLATE_POPOVER', text }, deps);
}

/**
 * Handles keyboard shortcut commands (Alt+T) on the active tab.
 */
export async function handleCommand(command, tab, deps = {}) {
  if (command !== 'translate-selection') return false;
  return injectAndDispatch(tab, { type: 'TRANSLATE_ACTIVE_SELECTION' }, deps);
}

/**
 * Processes runtime messages from the Shadow DOM translation overlay.
 */
export async function handleTranslateMessage(message, deps = {}) {
  const type = message?.type;
  if (type === 'TRANSLATE_PING') {
    return { ok: true };
  }

  const readSettingsFn = deps.readSettings
    ?? (async () => {
      const uiLang = globalThis.chrome?.i18n?.getUILanguage?.() || 'en';
      const prefs = await readPreferences(uiLang, releasePolicy.rotationScope);
      return prefs.settings;
    });

  if (type === 'TRANSLATE_REQUEST') {
    try {
      const settings = await readSettingsFn();
      const cfg = settings?.translate ?? {};
      if (cfg.enabled === false) {
        return { ok: false, errorCode: 'TRANSLATE_DISABLED' };
      }

      const translator = deps.translator ?? defaultTranslator;
      const result = await translator.translate({
        text: message.text,
        sourceLang: message.sourceLang ?? 'auto',
        targetLang: message.targetLang ?? cfg.targetLang ?? 'vi',
        provider: cfg.provider ?? 'chrome-builtin',
        endpoint: cfg.customEndpoint ?? ''
      });
      return { ok: true, result };
    } catch (error) {
      return { ok: false, errorCode: error?.code || 'TRANSLATE_ERROR' };
    }
  }

  if (type === 'VOCAB_SAVE') {
    try {
      const storage = deps.storage ?? globalThis.chrome?.storage?.local;
      const todayKey = deps.todayKey ?? localDateKey();
      const saved = await saveVocabItem(message.entry, todayKey, storage);
      return { ok: true, entry: saved.entry, total: saved.total, isNew: saved.isNew };
    } catch {
      return { ok: false, errorCode: 'VOCAB_SAVE_ERROR' };
    }
  }

  if (type === 'VOCAB_CHECK') {
    try {
      const storage = deps.storage ?? globalThis.chrome?.storage?.local;
      const key = normalizeWordKey(message.word);
      if (!key) return { ok: true, saved: false };
      const list = await readVocab(storage);
      return { ok: true, saved: list.some(item => item.id === key) };
    } catch {
      return { ok: true, saved: false };
    }
  }

  return null;
}

if (globalThis.chrome?.runtime?.onInstalled) {
  chrome.runtime.onInstalled.addListener(() => {
    if (releasePolicy.rotationScope === 'installation') {
      void initializeInstallation().catch(error => console.error('FreshMind storage initialization failed.', error));
    }
    registerContextMenu(chrome.contextMenus, chrome.i18n);
  });

  chrome.contextMenus?.onClicked?.addListener((info, tab) => {
    void handleContextMenuClick(info, tab);
  });

  chrome.commands?.onCommand?.addListener((command, tab) => {
    void handleCommand(command, tab);
  });

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (!message || !['TRANSLATE_PING', 'TRANSLATE_REQUEST', 'VOCAB_SAVE', 'VOCAB_CHECK'].includes(message.type)) {
      return false;
    }
    void handleTranslateMessage(message).then(sendResponse);
    return true;
  });
}
