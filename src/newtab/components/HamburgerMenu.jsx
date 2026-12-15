import { useEffect, useRef } from 'preact/hooks';

export function HamburgerMenu({
  open,
  onToggle,
  onClose,
  onOpenSettings,
  onOpenHistory,
  onOpenVocab,
  onSyncNews,
  syncing,
  t
}) {
  const containerRef = useRef(null);
  const toggleRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const handleKeyDown = event => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        toggleRef.current?.focus({ preventScroll: true });
      }
    };

    const handlePointerDown = event => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('pointerdown', handlePointerDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [open, onClose]);

  return (
    <div ref={containerRef}>
      <button
        ref={toggleRef}
        id="menu-toggle"
        class="hamburger-btn"
        type="button"
        aria-expanded={open}
        aria-controls="nav-drawer"
        aria-label={t('menuToggle')}
        onClick={onToggle}
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 16 16"
          shape-rendering="crispEdges"
          aria-hidden="true"
        >
          <rect x="2" y="3" width="12" height="2" fill="currentColor" />
          <rect x="2" y="7" width="12" height="2" fill="currentColor" />
          <rect x="2" y="11" width="12" height="2" fill="currentColor" />
        </svg>
      </button>

      <aside id="nav-drawer" class="nav-drawer pixel-box" hidden={!open} aria-label={t('menuTitle')}>
        <p class="nav-drawer-title">{t('menuTitle')}</p>
        <button
          id="history-button"
          class="nav-drawer-item"
          type="button"
          aria-haspopup="dialog"
          aria-controls="history-dialog"
          onClick={() => {
            onClose();
            onOpenHistory();
          }}
        >
          {t('historyTitle')}
        </button>
        <button
          id="vocab-button"
          class="nav-drawer-item"
          type="button"
          aria-haspopup="dialog"
          aria-controls="vocab-dialog"
          onClick={() => {
            onClose();
            onOpenVocab();
          }}
        >
          {t('vocabTitle')}
        </button>
        <button
          id="settings-button"
          class="nav-drawer-item"
          type="button"
          aria-haspopup="dialog"
          aria-controls="settings-dialog"
          onClick={() => {
            onClose();
            onOpenSettings();
          }}
        >
          {t('settingsTitle')}
        </button>
        <button
          id="drawer-sync-news"
          class="nav-drawer-item"
          type="button"
          disabled={syncing}
          onClick={() => {
            onClose();
            onSyncNews();
          }}
        >
          {t('aiNewsSync')}
        </button>
      </aside>
    </div>
  );
}

