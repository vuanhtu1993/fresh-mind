import { expect, it } from 'vitest';
import {
  clampPopoverPosition,
  extractContextSentence,
  isEditableTarget,
  isVocabularyCandidate
} from '../../src/content/translate-helpers.js';

it('detects input, textarea, and contenteditable targets', () => {
  expect(isEditableTarget({ tagName: 'INPUT', isContentEditable: false })).toBe(true);
  expect(isEditableTarget({ tagName: 'TEXTAREA', isContentEditable: false })).toBe(true);
  expect(isEditableTarget({ tagName: 'DIV', isContentEditable: true })).toBe(true);
  expect(isEditableTarget({ tagName: 'P', isContentEditable: false })).toBe(false);
});

it('clamps popover coordinates inside the viewport bounds', () => {
  const pos = clampPopoverPosition(
    { left: 950, top: 760, bottom: 780 },
    { width: 320, height: 180 },
    { width: 1024, height: 800 }
  );
  expect(pos.x).toBeLessThanOrEqual(1024 - 320 - 12);
  expect(pos.y).toBeLessThanOrEqual(800 - 180 - 12);
  expect(pos.x).toBeGreaterThanOrEqual(12);
  expect(pos.y).toBeGreaterThanOrEqual(12);
});

it('extracts enclosing context sentence and identifies vocabulary candidates', () => {
  const paragraph = 'First sentence here. Reading native articles builds strong intuition! Another line follows.';
  expect(extractContextSentence(paragraph, 'intuition')).toBe('Reading native articles builds strong intuition!');
  expect(isVocabularyCandidate('intuition')).toBe(true);
  expect(isVocabularyCandidate('one two three four five six seven')).toBe(false);
});

