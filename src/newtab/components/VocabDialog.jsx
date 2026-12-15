import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { exportVocabCsv } from '../../../extension/lib/vocab.js';

function speakWord(text) {
  if (!text || typeof window.speechSynthesis === 'undefined') return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = 0.95;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore speech synthesis errors.
  }
}

export function VocabDialog({ open, vocab, onClose, onAdd, onDelete, t }) {
  const dialogRef = useRef(null);
  const [query, setQuery] = useState('');
  const [word, setWord] = useState('');
  const [translation, setTranslation] = useState('');
  const [contextSentence, setContextSentence] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setQuery('');
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const filtered = useMemo(() => {
    const list = Array.isArray(vocab) ? vocab : [];
    const needle = query.trim().toLowerCase();
    if (!needle) return list;
    return list.filter(item => (
      item.word?.toLowerCase().includes(needle)
      || item.translation?.toLowerCase().includes(needle)
      || item.contextSentence?.toLowerCase().includes(needle)
    ));
  }, [vocab, query]);

  async function handleAddSubmit(event) {
    event.preventDefault();
    if (!word.trim() || !translation.trim()) return;
    const ok = await onAdd({
      word: word.trim(),
      translation: translation.trim(),
      contextSentence: contextSentence.trim()
    });
    if (ok) {
      setWord('');
      setTranslation('');
      setContextSentence('');
    }
  }

  function handleExportCsv() {
    const csv = exportVocabCsv(vocab);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'freshmind-vocabulary.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <dialog
      ref={dialogRef}
      id="vocab-dialog"
      class="vocab-dialog"
      aria-labelledby="vocab-heading"
      onClose={onClose}
    >
      <div class="dialog-heading">
        <h2 id="vocab-heading">{t('vocabTitle')} ({vocab.length})</h2>
        <button type="button" data-close-dialog onClick={() => dialogRef.current?.close()}>
          {t('closeDialog')}
        </button>
      </div>

      <form class="vocab-form" onSubmit={handleAddSubmit}>
        <div class="vocab-form-grid">
          <div class="setting">
            <label for="vocab-word-input">{t('vocabWordLabel')}</label>
            <input
              id="vocab-word-input"
              type="text"
              value={word}
              onInput={event => setWord(event.currentTarget.value)}
              required
            />
          </div>
          <div class="setting">
            <label for="vocab-meaning-input">{t('vocabMeaningLabel')}</label>
            <input
              id="vocab-meaning-input"
              type="text"
              value={translation}
              onInput={event => setTranslation(event.currentTarget.value)}
              required
            />
          </div>
        </div>
        <div class="setting">
          <label for="vocab-context-input">{t('vocabContextLabel')}</label>
          <input
            id="vocab-context-input"
            type="text"
            value={contextSentence}
            onInput={event => setContextSentence(event.currentTarget.value)}
          />
        </div>
        <div class="vocab-toolbar">
          <button id="vocab-add-btn" class="primary" type="submit">
            {t('vocabAddWord')}
          </button>
          <button
            id="vocab-export-csv"
            type="button"
            disabled={!vocab.length}
            onClick={handleExportCsv}
          >
            {t('vocabExportCsv')}
          </button>
        </div>
      </form>

      <div class="setting vocab-search-wrap">
        <label for="vocab-search">{t('vocabSearchPlaceholder')}</label>
        <input
          id="vocab-search"
          type="search"
          placeholder={t('vocabSearchPlaceholder')}
          value={query}
          onInput={event => setQuery(event.currentTarget.value)}
        />
      </div>

      {filtered.length === 0 ? (
        <p class="setting-help">{t('vocabEmpty')}</p>
      ) : (
        <ul id="vocab-list" class="vocab-list">
          {filtered.map(item => (
            <li key={item.id} class="vocab-item">
              <div class="vocab-item-main">
                <div class="vocab-item-top">
                  <strong>{item.word}</strong>
                  {item.ipa && <span class="vocab-ipa">{item.ipa}</span>}
                  {item.pos && <span class="vocab-pos">{item.pos}</span>}
                  <span class="vocab-box-pill">{t('vocabBoxLabel')} {item.box || 1}/5</span>
                </div>
                <p class="vocab-item-meaning">{item.translation}</p>
                {item.contextSentence && (
                  <p class="vocab-context">“{item.contextSentence}”</p>
                )}
              </div>
              <div class="vocab-item-actions">
                <button
                  type="button"
                  class="vocab-mini-btn"
                  onClick={() => speakWord(item.word)}
                >
                  {t('translateListen')}
                </button>
                <button
                  type="button"
                  class="vocab-mini-btn vocab-delete-btn"
                  onClick={() => onDelete(item.id)}
                >
                  {t('vocabDelete')}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </dialog>
  );
}

