import { render } from 'preact';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import {
  clampPopoverPosition,
  extractContextSentence,
  isEditableTarget,
  isVocabularyCandidate
} from './translate-helpers.js';
import translateCss from './translate.css';

const ROOT_ID = 'freshmind-translate-root';
const MAX_CHARS = 1000;
let mountedHost = null;

function ensureHostConnected() {
  const host = mountedHost || document.getElementById(ROOT_ID);
  if (host && !host.isConnected) {
    (document.documentElement || document.body)?.appendChild(host);
  }
  return host;
}

function msg(key, fallback) {
  try {
    return chrome.i18n?.getMessage?.(key) || fallback;
  } catch {
    return fallback;
  }
}

function speakWord(text) {
  if (!text || typeof window.speechSynthesis === 'undefined') return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = 0.95;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore speech synthesis errors on restricted pages.
  }
}

function readCurrentSelection() {
  const selection = window.getSelection?.();
  if (!selection || selection.rangeCount === 0 || selection.isCollapsed) return null;
  const text = selection.toString().trim();
  if (!text) return null;

  const anchorEl = selection.anchorNode?.nodeType === 1
    ? selection.anchorNode
    : selection.anchorNode?.parentElement;
  if (isEditableTarget(anchorEl)) return null;

  const range = selection.getRangeAt(0);
  const rawRect = range.getBoundingClientRect();
  const rect = {
    left: rawRect.left || 24,
    top: rawRect.top || 24,
    bottom: rawRect.bottom || 48
  };

  const blockNode = anchorEl?.closest?.('p, li, blockquote, div, article, section, h1, h2, h3, h4, td')
    || anchorEl;
  const blockText = blockNode?.textContent || '';
  const contextSentence = isVocabularyCandidate(text)
    ? extractContextSentence(blockText, text)
    : '';

  return { text, rect, contextSentence };
}

function TranslateOverlay() {
  const [trigger, setTrigger] = useState(null);
  const [popover, setPopover] = useState(null);
  const [copied, setCopied] = useState(false);
  const prewarmTimerRef = useRef(null);
  const selectionTimerRef = useRef(null);
  const translateSettingsRef = useRef(null);
  const popoverRef = useRef(null);

  useLayoutEffect(() => {
    const el = popoverRef.current;
    if (!el || !popover) return;
    const rect = el.getBoundingClientRect();
    const clamped = clampPopoverPosition(
      popover.anchorRect || { left: popover.pos.x, top: popover.pos.y, bottom: popover.pos.y },
      { width: rect.width, height: rect.height },
      { width: window.innerWidth, height: window.innerHeight }
    );
    if (clamped.x !== popover.pos.x || clamped.y !== popover.pos.y) {
      setPopover(prev => (prev ? { ...prev, pos: clamped } : null));
    }
  }, [popover]);

  const clearPrewarmTimer = useCallback(() => {
    if (prewarmTimerRef.current) {
      clearTimeout(prewarmTimerRef.current);
      prewarmTimerRef.current = null;
    }
  }, []);

  const clearSelectionTimer = useCallback(() => {
    if (selectionTimerRef.current) {
      clearTimeout(selectionTimerRef.current);
      selectionTimerRef.current = null;
    }
  }, []);

  const closeAll = useCallback(() => {
    clearPrewarmTimer();
    clearSelectionTimer();
    setTrigger(null);
    setPopover(null);
    setCopied(false);
  }, [clearPrewarmTimer, clearSelectionTimer]);

  const openAndTranslate = useCallback(async ({ text, rect, contextSentence = '' }) => {
    const cleanText = typeof text === 'string' ? text.trim() : '';
    if (!cleanText) return;

    ensureHostConnected();
    clearPrewarmTimer();
    clearSelectionTimer();
    setTrigger(null);
    setCopied(false);

    const pos = clampPopoverPosition(
      rect || { left: 24, top: 24, bottom: 48 },
      { width: 340, height: 210 },
      { width: window.innerWidth, height: window.innerHeight }
    );

    if ([...cleanText].length > MAX_CHARS) {
      setPopover({
        text: cleanText,
        contextSentence,
        contextTranslation: '',
        anchorRect: rect || { left: 24, top: 24, bottom: 48 },
        pos,
        loading: false,
        translation: '',
        ipa: '',
        senses: [],
        selectedPos: '',
        editableMeaning: '',
        error: msg('translateTooLong', 'Selection exceeds 1,000 characters.'),
        saved: false
      });
      return;
    }

    setPopover({
      text: cleanText,
      contextSentence,
      contextTranslation: '',
      anchorRect: rect || { left: 24, top: 24, bottom: 48 },
      pos,
      loading: true,
      translation: '',
      ipa: '',
      senses: [],
      selectedPos: '',
      editableMeaning: '',
      error: '',
      saved: false
    });

    try {
      const response = await chrome.runtime.sendMessage({
        type: 'TRANSLATE_REQUEST',
        text: cleanText,
        contextSentence
      });

      if (!response?.ok) {
        const code = response?.errorCode;
        const errorText = code === 'BUILTIN_UNAVAILABLE'
          ? msg('translateUnavailable', 'Chrome on-device Translator is unavailable.')
          : code === 'TOO_LONG'
            ? msg('translateTooLong', 'Selection exceeds 1,000 characters.')
            : msg('translateError', 'Could not translate this selection.');

        setPopover(prev => (prev ? { ...prev, loading: false, error: errorText } : null));
        return;
      }

      let alreadySaved = false;
      if (isVocabularyCandidate(cleanText)) {
        try {
          const check = await chrome.runtime.sendMessage({ type: 'VOCAB_CHECK', word: cleanText });
          alreadySaved = Boolean(check?.saved);
        } catch {
          alreadySaved = false;
        }
      }

      const senses = Array.isArray(response.result?.senses) ? response.result.senses : [];
      const translatedText = response.result?.translatedText || '';

      setPopover(prev => (prev ? {
        ...prev,
        loading: false,
        translation: translatedText,
        ipa: response.result?.ipa || '',
        senses,
        selectedPos: senses[0] ? senses[0][0] : '',
        editableMeaning: translatedText,
        contextTranslation: response.result?.contextTranslation || '',
        detectedSourceLang: response.result?.detectedSourceLang || 'en',
        saved: alreadySaved
      } : null));
    } catch {
      setPopover(prev => (prev ? {
        ...prev,
        loading: false,
        error: msg('translateError', 'Could not translate this selection.')
      } : null));
    }
  }, [clearPrewarmTimer, clearSelectionTimer]);

  useEffect(() => {
    const handleMessage = message => {
      if (message?.type === 'OPEN_TRANSLATE_POPOVER') {
        const current = readCurrentSelection();
        void openAndTranslate({
          text: message.text || current?.text || '',
          rect: current?.rect || { left: 24, top: 24, bottom: 48 },
          contextSentence: current?.contextSentence || ''
        });
      } else if (message?.type === 'TRANSLATE_ACTIVE_SELECTION') {
        const current = readCurrentSelection();
        if (current) {
          void openAndTranslate(current);
        }
      }
    };

    chrome.runtime?.onMessage?.addListener(handleMessage);
    return () => {
      chrome.runtime?.onMessage?.removeListener(handleMessage);
    };
  }, [openAndTranslate]);

  useEffect(() => {
    let active = true;
    const loadSettings = async () => {
      try {
        const res = await chrome.storage?.local?.get?.('settings');
        if (active && res?.settings?.translate) {
          translateSettingsRef.current = res.settings.translate;
        }
      } catch {
        // Ignore storage read errors when context is invalidated.
      }
    };
    void loadSettings();

    const handleStorageChange = (changes, areaName) => {
      if (areaName === 'local' && changes?.settings) {
        translateSettingsRef.current = changes.settings.newValue?.translate ?? null;
      }
    };
    chrome.storage?.onChanged?.addListener?.(handleStorageChange);

    return () => {
      active = false;
      chrome.storage?.onChanged?.removeListener?.(handleStorageChange);
    };
  }, []);

  useEffect(() => {
    const readTranslateSettings = async () => {
      if (translateSettingsRef.current !== null) {
        return translateSettingsRef.current;
      }
      try {
        const res = await chrome.storage?.local?.get?.('settings');
        const cfg = res?.settings?.translate ?? null;
        translateSettingsRef.current = cfg;
        return cfg;
      } catch {
        return null;
      }
    };

    const handleKeyDown = event => {
      if (event.key === 'Escape') {
        closeAll();
      }
    };

    const handlePointerDown = event => {
      const host = document.getElementById(ROOT_ID) || mountedHost;
      if (!host) {
        clearSelectionTimer();
        return;
      }
      const path = event.composedPath?.() || [];
      if (!path.includes(host)) {
        closeAll();
      }
    };

    const handleSelectionEnd = async event => {
      if (typeof event.button === 'number' && event.button !== 0) return;

      const host = document.getElementById(ROOT_ID) || mountedHost;
      const path = event.composedPath?.() || [];
      if (host && path.includes(host)) return;
      if (isEditableTarget(event.target)) return;

      const processSelection = async () => {
        const current = readCurrentSelection();
        if (!current) return false;

        if (event.altKey) {
          void openAndTranslate(current);
          return true;
        }

        const translateCfg = await readTranslateSettings();
        if (translateCfg?.enabled === false) return false;
        if (translateCfg?.triggerMode !== 'selection-icon') return false;

        ensureHostConnected();
        const pos = clampPopoverPosition(
          current.rect,
          { width: 92, height: 34 },
          { width: window.innerWidth, height: window.innerHeight }
        );
        setTrigger({ ...current, pos });
        return true;
      };

      const handled = await processSelection();
      if (!handled) {
        clearSelectionTimer();
        selectionTimerRef.current = setTimeout(() => {
          selectionTimerRef.current = null;
          void processSelection();
        }, 0);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('mouseup', handleSelectionEnd, { capture: true });
    window.addEventListener('dblclick', handleSelectionEnd, { capture: true });
    return () => {
      clearPrewarmTimer();
      clearSelectionTimer();
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('mouseup', handleSelectionEnd, { capture: true });
      window.removeEventListener('dblclick', handleSelectionEnd, { capture: true });
    };
  }, [clearPrewarmTimer, clearSelectionTimer, closeAll, openAndTranslate]);

  async function handleCopy() {
    if (!popover?.translation) return;
    try {
      await navigator.clipboard.writeText(popover.translation);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  async function handleSaveWord() {
    if (!popover?.translation || popover.saved) return;
    try {
      const response = await chrome.runtime.sendMessage({
        type: 'VOCAB_SAVE',
        entry: {
          word: popover.text,
          translation: (popover.editableMeaning || popover.translation).trim(),
          ipa: popover.ipa || '',
          pos: popover.selectedPos || '',
          contextSentence: popover.contextSentence || '',
          sourceTitle: document.title || '',
          sourceUrl: window.location.href || '',
          sourceLang: popover.detectedSourceLang || 'en'
        }
      });
      if (response?.ok) {
        setPopover(prev => (prev ? { ...prev, saved: true } : null));
      }
    } catch {
      // Keep UI responsive even if saving fails.
    }
  }

  return (
    <>
      {trigger && !popover && (
        <button
          type="button"
          class="fm-trigger"
          style={{ left: `${trigger.pos.x}px`, top: `${trigger.pos.y}px` }}
          onMouseEnter={() => {
            clearPrewarmTimer();
            prewarmTimerRef.current = setTimeout(() => {
              prewarmTimerRef.current = null;
              try {
                void chrome.runtime.sendMessage({
                  type: 'TRANSLATE_PREWARM',
                  text: trigger.text,
                  contextSentence: trigger.contextSentence
                })?.catch?.(() => {});
              } catch {
                // Ignore prewarm errors when context is invalidated.
              }
            }, 120);
          }}
          onMouseLeave={clearPrewarmTimer}
          onClick={() => void openAndTranslate(trigger)}
        >
          {msg('translateTitle', 'Translate')}
        </button>
      )}

      {popover && (
        <section
          ref={popoverRef}
          class="fm-popover"
          role="dialog"
          aria-label={msg('translateTitle', 'FreshMind Translate')}
          style={{ left: `${popover.pos.x}px`, top: `${popover.pos.y}px` }}
        >
          <div class="fm-header">
            <h2 class="fm-title">{msg('translateTitle', 'FreshMind Translate')}</h2>
            <button
              type="button"
              class="fm-close"
              aria-label={msg('translateClose', 'Close translation')}
              onClick={closeAll}
            >
              ×
            </button>
          </div>

          <div class="fm-source-row">
            <p class="fm-source">{popover.text}</p>
            {popover.ipa && <span class="fm-ipa">{popover.ipa}</span>}
          </div>

          {popover.loading && (
            <p class="fm-status">{msg('translateLoading', 'Translating...')}</p>
          )}

          {popover.error && (
            <p class="fm-error" role="alert">{popover.error}</p>
          )}

          {popover.translation && (
            <p class="fm-translation">{popover.translation}</p>
          )}

          {popover.senses?.length > 0 && (
            <div class="fm-senses" role="group" aria-label={msg('translateDictBadge', 'Dictionary')}>
              {popover.senses.map(([pos, meaning], idx) => {
                const isActive = popover.selectedPos === pos && popover.editableMeaning === meaning;
                return (
                  <button
                    key={`${pos}-${idx}`}
                    type="button"
                    class={`fm-sense-btn${isActive ? ' is-active' : ''}`}
                    aria-pressed={isActive}
                    onClick={() => setPopover(prev => (prev ? {
                      ...prev,
                      editableMeaning: meaning,
                      selectedPos: pos
                    } : null))}
                  >
                    ({pos}) {meaning}
                  </button>
                );
              })}
            </div>
          )}

          {popover.translation && isVocabularyCandidate(popover.text) && (
            <input
              type="text"
              class="fm-edit-meaning"
              aria-label={msg('translateEditMeaning', 'Meaning to save')}
              value={popover.editableMeaning}
              onInput={event => {
                const value = event.currentTarget.value;
                setPopover(prev => (prev ? { ...prev, editableMeaning: value } : null));
              }}
            />
          )}

          {popover.contextSentence && (
            <div class="fm-context-box">
              <p class="fm-context">“{popover.contextSentence}”</p>
              {popover.contextTranslation && (
                <p class="fm-context-translation">
                  <span class="fm-context-label">{msg('translateContextLabel', 'In context')}:</span>{' '}
                  {popover.contextTranslation}
                </p>
              )}
            </div>
          )}

          <div class="fm-actions">
            <button
              type="button"
              class="fm-btn"
              onClick={() => speakWord(popover.text)}
            >
              {msg('translateListen', 'Listen')}
            </button>

            {popover.translation && (
              <button
                type="button"
                class="fm-btn"
                onClick={handleCopy}
              >
                {copied ? msg('translateCopied', 'Copied') : msg('translateCopy', 'Copy')}
              </button>
            )}

            {popover.translation && isVocabularyCandidate(popover.text) && (
              <button
                type="button"
                class={`fm-btn ${popover.saved ? 'fm-btn-saved' : 'fm-btn-primary'}`}
                disabled={popover.saved}
                onClick={handleSaveWord}
              >
                {popover.saved
                  ? msg('translateSavedWord', 'Saved ✓')
                  : msg('translateSaveWord', 'Save word')}
              </button>
            )}
          </div>
        </section>
      )}
    </>
  );
}

function mountTranslateOverlay() {
  if (window.__freshmindTranslateMounted) {
    const existing = ensureHostConnected();
    if (existing?.isConnected && existing.shadowRoot) return;
  }
  window.__freshmindTranslateMounted = true;

  let host = document.getElementById(ROOT_ID);
  if (!host) {
    host = document.createElement('div');
    host.id = ROOT_ID;
    (document.documentElement || document.body).appendChild(host);
  }
  mountedHost = host;
  const shadow = host.shadowRoot || host.attachShadow({ mode: 'open' });
  const style = document.createElement('style');
  style.textContent = translateCss;
  const container = document.createElement('div');
  shadow.replaceChildren(style, container);
  render(<TranslateOverlay />, container);
}

mountTranslateOverlay();

