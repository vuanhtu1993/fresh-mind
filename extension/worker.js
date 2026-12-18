import { localDateKey } from './lib/daily.js';
import { createDictionaryService, isSingleEnglishWord } from './lib/dictionary.js';
import { releasePolicy } from './lib/release-policy.js';
import { initializeInstallation, readPreferences } from './lib/storage.js';
import { createTranslatorService } from './lib/translator.js';
import { normalizeWordKey, readVocab, saveVocabItem } from './lib/vocab.js';

export const CONTEXT_MENU_ID = 'freshmind-translate-selection';
export const DYNAMIC_SCRIPT_ID = 'freshmind-translate';

const defaultTranslator = createTranslatorService();
const defaultDictionary = createDictionaryService();
let cachedSettings = null;

/**
 * Clears the in-memory settings cache so the next request reloads from storage.
 */
export function resetSettingsCache() {
  cachedSettings = null;
}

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
 * Synchronizes dynamic content script registration with translate settings and optionally injects open tabs.
 */
export async function syncDynamicContentScript(settings, deps = {}) {
  const scripting = deps.scripting ?? globalThis.chrome?.scripting;
  if (!scripting) return { ok: false, reason: 'NO_SCRIPTING' };

  const permissionsContains = deps.permissionsContains
    ?? (opts => globalThis.chrome?.permissions?.contains?.(opts));
  const tabsQuery = deps.tabsQuery
    ?? (opts => globalThis.chrome?.tabs?.query?.(opts));
  const executeScript = deps.executeScript
    ?? (opts => scripting.executeScript?.(opts));
  const injectOpenTabs = Boolean(deps.injectOpenTabs);

  const shouldRegister = settings?.translate?.enabled !== false
    && settings?.translate?.triggerMode === 'selection-icon';

  if (!shouldRegister) {
    try {
      await scripting.unregisterContentScripts({ ids: [DYNAMIC_SCRIPT_ID] });
    } catch {
      // Ignore when script is not registered.
    }
    return { ok: true, registered: false };
  }

  const hasPermission = permissionsContains
    ? Boolean(await permissionsContains({ origins: ['<all_urls>'] }))
    : true;
  if (!hasPermission) {
    return { ok: false, reason: 'NO_PERMISSION' };
  }

  try {
    await scripting.unregisterContentScripts({ ids: [DYNAMIC_SCRIPT_ID] });
  } catch {
    // Ignore if not previously registered.
  }

  await scripting.registerContentScripts([{
    id: DYNAMIC_SCRIPT_ID,
    matches: ['<all_urls>'],
    js: ['content-translate.js'],
    runAt: 'document_idle',
    persistAcrossSessions: true
  }]);

  if (injectOpenTabs && tabsQuery) {
    const tabs = (await tabsQuery({ url: ['http://*/*', 'https://*/*'] })) || [];
    const targets = tabs.filter(tab => tab?.id && isInjectableUrl(tab.url));
    await Promise.allSettled(
      targets.map(tab => executeScript({ target: { tabId: tab.id }, files: ['content-translate.js'] }))
    );
  }

  return { ok: true, registered: true };
}

async function syncFromStoredSettings(injectOpenTabs = false) {
  const uiLang = globalThis.chrome?.i18n?.getUILanguage?.() || 'en';
  const prefs = await readPreferences(uiLang, releasePolicy.rotationScope);
  cachedSettings = prefs.settings;
  return syncDynamicContentScript(prefs.settings, { injectOpenTabs });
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
      if (cachedSettings !== null) return cachedSettings;
      const uiLang = globalThis.chrome?.i18n?.getUILanguage?.() || 'en';
      const prefs = await readPreferences(uiLang, releasePolicy.rotationScope);
      cachedSettings = prefs.settings;
      return cachedSettings;
    });

  if (type === 'TRANSLATE_PREWARM') {
    try {
      const settings = await readSettingsFn();
      const cfg = settings?.translate ?? {};
      if (cfg.enabled === false || (cfg.provider ?? 'chrome-builtin') !== 'chrome-builtin') {
        return { ok: false, skipped: true };
      }

      const translator = deps.translator ?? defaultTranslator;
      const targetLang = message.targetLang ?? cfg.targetLang ?? 'vi';
      const sourceLang = message.sourceLang ?? 'auto';
      const mainText = typeof message.text === 'string' ? message.text.trim() : '';

      if (mainText) {
        const tasks = [
          translator.translate({
            text: message.text,
            sourceLang,
            targetLang,
            provider: 'chrome-builtin'
          })
        ];
        const contextText = typeof message.contextSentence === 'string' ? message.contextSentence.trim() : '';
        if (contextText && contextText !== mainText) {
          tasks.push(
            translator.translate({
              text: message.contextSentence,
              sourceLang,
              targetLang,
              provider: 'chrome-builtin'
            })
          );
        }
        await Promise.allSettled(tasks);
        return { ok: true };
      }

      await translator.prewarm?.({ targetLang });
      return { ok: true };
    } catch {
      return { ok: false, skipped: true };
    }
  }

  if (type === 'TRANSLATE_REQUEST') {
    try {
      const settings = await readSettingsFn();
      const cfg = settings?.translate ?? {};
      if (cfg.enabled === false) {
        return { ok: false, errorCode: 'TRANSLATE_DISABLED' };
      }

      const translator = deps.translator ?? defaultTranslator;
      const sourceLang = message.sourceLang ?? 'auto';
      const targetLang = message.targetLang ?? cfg.targetLang ?? 'vi';
      const provider = cfg.provider ?? 'chrome-builtin';
      const endpoint = cfg.customEndpoint ?? '';
      const contextSentence = typeof message.contextSentence === 'string' ? message.contextSentence.trim() : '';
      const trimmedText = typeof message.text === 'string' ? message.text.trim() : '';

      // Tier-1: instant offline EN->VI dictionary lookup for single English words
      if (targetLang === 'vi' && isSingleEnglishWord(trimmedText)) {
        const dict = deps.dictionary ?? defaultDictionary;
        const hit = await dict.lookup(trimmedText).catch(() => null);
        if (hit) {
          let contextTranslation = '';
          if (contextSentence && contextSentence !== trimmedText) {
            try {
              const ctxRes = await translator.translate({
                text: contextSentence,
                sourceLang,
                targetLang,
                provider,
                endpoint
              });
              contextTranslation = String(ctxRes?.translatedText ?? '');
            } catch {
              // Dictionary lookup must never fail when translator is unavailable
              contextTranslation = '';
            }
          }

          return {
            ok: true,
            result: {
              translatedText: hit.primaryTranslation,
              detectedSourceLang: 'en',
              cached: true,
              source: 'dictionary',
              lemma: hit.lemma,
              ipa: hit.ipa,
              senses: hit.senses,
              contextTranslation
            }
          };
        }
      }

      // Tier-2: fallback to Chrome Translator API / custom HTTP provider
      const mainPromise = translator.translate({
        text: message.text,
        sourceLang,
        targetLang,
        provider,
        endpoint
      });

      const hasDistinctContext = Boolean(contextSentence && contextSentence !== trimmedText);

      if (!hasDistinctContext) {
        const result = await mainPromise;
        return { ok: true, result: { ...result, source: 'translator', contextTranslation: '' } };
      }

      const contextPromise = translator.translate({
        text: message.contextSentence,
        sourceLang,
        targetLang,
        provider,
        endpoint
      });

      const [mainSettled, contextSettled] = await Promise.allSettled([mainPromise, contextPromise]);
      if (mainSettled.status === 'rejected') {
        throw mainSettled.reason;
      }

      const contextTranslation = contextSettled.status === 'fulfilled'
        ? String(contextSettled.value?.translatedText ?? '')
        : '';

      return {
        ok: true,
        result: {
          ...mainSettled.value,
          source: 'translator',
          contextTranslation
        }
      };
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
    void syncFromStoredSettings(true).catch(() => {});
  });

  chrome.runtime.onStartup?.addListener(() => {
    void syncFromStoredSettings(false).catch(() => {});
  });

  chrome.contextMenus?.onClicked?.addListener((info, tab) => {
    void handleContextMenuClick(info, tab);
  });

  chrome.commands?.onCommand?.addListener((command, tab) => {
    void handleCommand(command, tab);
  });

  chrome.storage?.onChanged?.addListener((changes, areaName) => {
    if (areaName === 'local' && changes?.settings) {
      cachedSettings = null;
      const nextSettings = changes.settings.newValue;
      const prevMode = changes.settings.oldValue?.translate?.triggerMode;
      const switchedToSelection = nextSettings?.translate?.triggerMode === 'selection-icon'
        && prevMode !== 'selection-icon';
      void syncDynamicContentScript(nextSettings, { injectOpenTabs: switchedToSelection }).catch(() => {});
    }
  });

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (!message || !['TRANSLATE_PING', 'TRANSLATE_PREWARM', 'TRANSLATE_REQUEST', 'VOCAB_SAVE', 'VOCAB_CHECK'].includes(message.type)) {
      return false;
    }
    void handleTranslateMessage(message).then(sendResponse);
    return true;
  });
}
