import { useEffect, useRef, useState } from 'preact/hooks';
import { readHistory } from '../../../extension/lib/storage.js';
import { attribution } from './QuoteCard.jsx';

export function HistoryDialog({ open, entries, today, formatDate, onClose, t }) {
  const dialogRef = useRef(null);
  const [items, setItems] = useState([]);
  const [errorKey, setErrorKey] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      setItems([]);
      setErrorKey('');
      dialog.showModal();

      let cancelled = false;
      chrome.storage.local.get(['history', 'dailySignal'])
        .then(storage => {
          if (cancelled) return;
          const byId = new Map(entries.map(entry => [entry.id, entry]));
          const next = [];
          for (const { date, quoteId } of readHistory(storage, today)) {
            const signal = byId.get(quoteId);
            if (signal) next.push({ date, signal });
          }
          setItems(next);
        })
        .catch(() => {
          if (!cancelled) setErrorKey('historyError');
        });

      return () => {
        cancelled = true;
      };
    }

    if (!open && dialog.open) {
      dialog.close();
    }
    return undefined;
  }, [open, entries, today]);

  const emptyMessage = errorKey ? t(errorKey) : (!items.length ? t('historyEmpty') : '');

  return (
    <dialog
      ref={dialogRef}
      id="history-dialog"
      aria-labelledby="history-heading"
      onClose={onClose}
    >
      <div class="dialog-heading">
        <h2 id="history-heading">{t('historyTitle')}</h2>
        <button type="button" data-close-dialog onClick={() => dialogRef.current?.close()}>
          {t('closeDialog')}
        </button>
      </div>

      <p id="history-empty" hidden={!emptyMessage}>{emptyMessage}</p>

      <ol id="history-list" class="history-list" hidden={!items.length}>
        {items.map(({ date, signal }) => (
          <li key={date}>
            <time dateTime={date}>{formatDate(date)}</time>
            <p lang={signal.lang}>{`“${signal.text}” — ${attribution(signal)}`}</p>
          </li>
        ))}
      </ol>
    </dialog>
  );
}

