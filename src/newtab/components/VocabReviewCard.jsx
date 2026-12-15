import { useEffect, useMemo, useState } from 'preact/hooks';
import { getDueVocab } from '../../../extension/lib/vocab.js';

function speakWord(text) {
  if (!text || typeof window.speechSynthesis === 'undefined') return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = 0.95;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore speech synthesis failures.
  }
}

export function VocabReviewCard({ vocab, todayKey, onReview, onOpenManager, t }) {
  const [revealed, setRevealed] = useState(false);

  const dueItems = useMemo(
    () => getDueVocab(vocab, todayKey),
    [vocab, todayKey]
  );
  const current = dueItems[0] || null;

  useEffect(() => {
    setRevealed(false);
  }, [current?.id]);

  if (!Array.isArray(vocab) || vocab.length === 0) {
    return null;
  }

  return (
    <section
      id="vocab-review-card"
      class="vocab-card pixel-box"
      aria-labelledby="vocab-review-heading"
    >
      <div class="vocab-card-header">
        <div class="vocab-card-title-row">
          <h2 id="vocab-review-heading" class="vocab-card-title">{t('vocabReviewTitle')}</h2>
          <span class="vocab-badge" id="vocab-due-badge">
            {dueItems.length} {t('vocabDueCount')}
          </span>
        </div>
        <button
          id="open-vocab-manager"
          type="button"
          class="vocab-link-btn"
          onClick={onOpenManager}
        >
          {t('vocabTitle')} ({vocab.length})
        </button>
      </div>

      {current ? (
        <div class="vocab-card-body">
          <div class="vocab-word-row">
            <div class="vocab-word-main">
              <strong id="vocab-current-word" class="vocab-word">{current.word}</strong>
              {current.ipa && <span class="vocab-ipa">{current.ipa}</span>}
              {current.pos && <span class="vocab-pos">{current.pos}</span>}
            </div>
            <div class="vocab-word-meta">
              <span class="vocab-box-pill">{t('vocabBoxLabel')} {current.box || 1}/5</span>
              <button
                type="button"
                class="vocab-mini-btn"
                onClick={() => speakWord(current.word)}
              >
                {t('translateListen')}
              </button>
            </div>
          </div>

          {current.contextSentence && (
            <p class="vocab-context">“{current.contextSentence}”</p>
          )}

          {revealed ? (
            <div class="vocab-answer">
              <p id="vocab-current-meaning" class="vocab-meaning">{current.translation}</p>
              <div class="vocab-review-actions">
                <button
                  id="vocab-again-btn"
                  type="button"
                  class="vocab-btn"
                  onClick={() => onReview(current.id, false)}
                >
                  {t('vocabAgain')}
                </button>
                <button
                  id="vocab-remembered-btn"
                  type="button"
                  class="vocab-btn vocab-btn-primary"
                  onClick={() => onReview(current.id, true)}
                >
                  {t('vocabRemembered')}
                </button>
              </div>
            </div>
          ) : (
            <button
              id="vocab-reveal-btn"
              type="button"
              class="vocab-btn vocab-btn-primary"
              onClick={() => setRevealed(true)}
            >
              {t('vocabShowMeaning')}
            </button>
          )}
        </div>
      ) : (
        <p id="vocab-caught-up" class="vocab-caught-up">{t('vocabAllCaughtUp')}</p>
      )}
    </section>
  );
}

