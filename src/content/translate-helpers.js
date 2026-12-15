/**
 * Returns true when the target element is an editable form control or contenteditable region.
 */
export function isEditableTarget(element) {
  if (!element) return false;
  if (element.isContentEditable) return true;
  const tag = typeof element.tagName === 'string' ? element.tagName.toUpperCase() : '';
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (typeof element.closest === 'function') {
    return Boolean(element.closest('input, textarea, select, [contenteditable="true"], [contenteditable=""]'));
  }
  return false;
}

/**
 * Computes viewport-clamped fixed coordinates for the floating translation popover.
 */
export function clampPopoverPosition(rect, box, viewport, margin = 12) {
  const vw = Math.max(viewport?.width ?? 1024, margin * 2 + 1);
  const vh = Math.max(viewport?.height ?? 768, margin * 2 + 1);
  const bw = Math.min(box?.width ?? 320, vw - margin * 2);
  const bh = Math.min(box?.height ?? 180, vh - margin * 2);

  const rawX = Number.isFinite(rect?.left) ? rect.left : margin;
  const maxX = Math.max(margin, vw - bw - margin);
  const x = Math.min(Math.max(margin, rawX), maxX);

  const preferredBelow = (Number.isFinite(rect?.bottom) ? rect.bottom : margin) + 8;
  const preferredAbove = (Number.isFinite(rect?.top) ? rect.top : margin) - bh - 8;
  let y = preferredBelow;
  if (preferredBelow + bh > vh - margin && preferredAbove >= margin) {
    y = preferredAbove;
  }
  const maxY = Math.max(margin, vh - bh - margin);
  y = Math.min(Math.max(margin, y), maxY);

  return { x: Math.round(x), y: Math.round(y) };
}

/**
 * Extracts the enclosing clause or sentence containing selectedText from a surrounding text block.
 * Splits at sentence terminators (. ! ?) and clause punctuation (, ;) when followed by whitespace.
 */
export function extractContextSentence(blockText, selectedText, maxLength = 320) {
  if (typeof blockText !== 'string' || typeof selectedText !== 'string') return '';
  const needle = selectedText.trim();
  const haystack = blockText.replace(/\s+/g, ' ').trim();
  if (!needle || !haystack) return '';

  const idx = haystack.toLowerCase().indexOf(needle.toLowerCase());
  if (idx === -1) return '';

  const isBoundary = i => (
    /[.!?,;]/.test(haystack[i]) && (i + 1 >= haystack.length || /\s/.test(haystack[i + 1]))
  );

  let start = 0;
  for (let i = idx - 1; i >= 0; i--) {
    if (isBoundary(i)) {
      start = i + 1;
      break;
    }
  }

  let end = haystack.length;
  for (let i = idx + needle.length; i < haystack.length; i++) {
    if (isBoundary(i)) {
      end = /[,;]/.test(haystack[i]) ? i : i + 1;
      break;
    }
  }

  const sentence = haystack.slice(start, end).trim();
  if (sentence.length <= maxLength) return sentence;
  return `${sentence.slice(0, maxLength - 1).trimEnd()}…`;
}

/**
 * Returns true when a selection looks like a word or short phrase worth saving to Vocabulary Bank.
 */
export function isVocabularyCandidate(text) {
  if (typeof text !== 'string') return false;
  const trimmed = text.trim().replace(/\s+/g, ' ');
  if (!trimmed || trimmed.length > 120) return false;
  return trimmed.split(' ').length <= 6;
}

