import { useEffect, useRef } from 'preact/hooks';

export function SearchBar({ visible, onError, t }) {
  const inputRef = useRef(null);
  const searchingRef = useRef(false);

  useEffect(() => {
    if (visible && document.activeElement === document.body) {
      inputRef.current?.focus({ preventScroll: true });
    }
  }, [visible]);

  async function handleSubmit(event) {
    event.preventDefault();
    const text = inputRef.current?.value.trim() ?? '';
    if (!text || searchingRef.current || !visible) return;
    searchingRef.current = true;
    try {
      await chrome.search.query({ text, disposition: 'CURRENT_TAB' });
    } catch {
      onError?.('searchError');
    } finally {
      searchingRef.current = false;
    }
  }

  return (
    <form id="search-form" class="search" role="search" hidden={!visible} onSubmit={handleSubmit}>
      <label for="search-input" class="sr-only">{t('searchLabel')}</label>
      <input
        ref={inputRef}
        id="search-input"
        type="search"
        enterKeyHint="search"
        autocomplete="off"
        spellCheck={false}
        required
        placeholder={t('searchPlaceholder')}
      />
      <button type="submit">{t('searchSubmit')}</button>
    </form>
  );
}

