import { render } from 'preact';
import { useCallback, useEffect, useState } from 'preact/hooks';
import {
  clampPopoverPosition,
  extractContextSentence,
  isEditableTarget,
  isVocabularyCandidate
} from './translate-helpers.js';
import translateCss from './translate.css';

const ROOT_ID = 'freshmind-translate-root';
const MAX_CHARS = 1000;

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

  const closeAll = useCallback(() => {
    setTrigger(null);
    setPopover(null);
    setCopied(false);
  }, []);

  const openAndTranslate = useCallback(async ({ text, rect, contextSentence = '' }) => {
    const cleanText = typeof text === 'string' ? text.trim() : '';
    if (!cleanText) return;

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
        pos,
        loading: false,
        translation: '',
        error: msg('translateTooLong', 'Selection exceeds 1,000 characters.'),
        saved: false
      });
      return;
    }

    setPopover({
      text: cleanText,
      contextSentence,
      pos,
      loading: true,
      translation: '',
      error: '',
      saved: false
    });

    try {
      const response = await chrome.runtime.sendMessage({
        type: 'TRANSLATE_REQUEST',
        text: cleanText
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

      setPopover(prev => (prev ? {
        ...prev,
        loading: false,
        translation: response.result?.translatedText || '',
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
  }, []);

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
    const handleKeyDown = event => {
      if (event.key === 'Escape') {
        closeAll();
      }
    };

    const handlePointerDown = event => {
      const host = document.getElementById(ROOT_ID);
      if (!host) return;
      const path = event.composedPath?.() || [];
      if (!path.includes(host)) {
        closeAll();
      }
    };

    const handleMouseUp = async event => {
      const host = document.getElementById(ROOT_ID);
      const path = event.composedPath?.() || [];
      if (host && path.includes(host)) return;
      if (isEditableTarget(event.target)) return;

      const current = readCurrentSelection();
      if (!current) return;

      if (event.altKey) {
        void openAndTranslate(current);
        return;
      }

      try {
        const { settings } = await chrome.storage.local.get('settings');
        if (settings?.translate?.enabled === false) return;
        if (settings?.translate?.triggerMode !== 'selection-icon') return;

        const pos = clampPopoverPosition(
          current.rect,
          { width: 92, height: 34 },
          { width: window.innerWidth, height: window.innerHeight }
        );
        setTrigger({ ...current, pos });
      } catch {
        // Ignore storage read errors when context is invalidated.
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [closeAll, openAndTranslate]);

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
          translation: popover.translation,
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
          onClick={() => void openAndTranslate(trigger)}
        >
          {msg('translateTitle', 'Translate')}
        </button>
      )}

      {popover && (
        <section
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

          {popover.contextSentence && (
            <p class="fm-context">“{popover.contextSentence}”</p>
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
  if (window.__freshmindTranslateMounted) return;
  window.__freshmindTranslateMounted = true;

  let host = document.getElementById(ROOT_ID);
  if (!host) {
    host = document.createElement('div');
    host.id = ROOT_ID;
    (document.body || document.documentElement).appendChild(host);
  }
  const shadow = host.shadowRoot || host.attachShadow({ mode: 'open' });
  const style = document.createElement('style');
  style.textContent = translateCss;
  const container = document.createElement('div');
  shadow.replaceChildren(style, container);
  render(<TranslateOverlay />, container);
}

mountTranslateOverlay();

