const TYPES = {
  QUOTE: 'typeQuote',
  CA_DAO: 'typeCaDao',
  TUC_NGU: 'typeTucNgu'
};

export function attribution(signal) {
  return signal.author ?? signal.source;
}

export function normalizeRenderedSignals(signals, fallback) {
  return Array.isArray(signals) && signals.length ? signals : [fallback];
}

export function formatSecondaryQuote(signal) {
  return `“${signal.text}” — ${attribution(signal)}`;
}

export function QuoteCard({
  signals,
  browserLanguage,
  fallback,
  todayKey,
  formattedDate,
  calmDone,
  onCalmStart,
  onCopy,
  onNext,
  t
}) {
  const rendered = normalizeRenderedSignals(signals, fallback);
  const [signal, additional] = rendered;

  return (
    <main class="daily pixel-box">
      <div class="quote-meta">
        <span id="quote-type" class="quote-type">{t(TYPES[signal.type] ?? 'fallbackType')}</span>
        <time id="today-date" class="quote-date" dateTime={todayKey}>{formattedDate}</time>
      </div>

      <figure class="quote">
        <blockquote>
          <p id="quote-text" lang={signal.lang ?? browserLanguage}>{signal.text}</p>
        </blockquote>
        <figcaption class="attribution">
          <span id="quote-attribution">{attribution(signal)}</span>
        </figcaption>
      </figure>

      <p
        id="quote-meaning"
        class="meaning"
        lang={signal.lang ?? browserLanguage}
        hidden={!signal.meaning}
      >
        {signal.meaning ?? ''}
      </p>

      {additional && (
        <p class="meaning" data-secondary-quote="true" lang={additional.lang}>
          {formatSecondaryQuote(additional)}
        </p>
      )}

      <div class="actions">
        <button
          id="calm-button"
          class="primary"
          type="button"
          aria-controls="calm-view"
          onClick={onCalmStart}
        >
          {t('calmStart')}
        </button>
        <button id="copy-button" type="button" onClick={onCopy}>
          {t('copyQuote')}
        </button>
        <button id="next-quote-button" type="button" onClick={onNext}>
          {t('nextQuote')}
        </button>
      </div>

      <p id="calm-done" class="calm-done" hidden={!calmDone}>
        {t('calmDone')}
      </p>
    </main>
  );
}

