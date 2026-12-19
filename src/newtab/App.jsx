import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { DEFAULT_STATIC_FEED_URL, loadLocalAiNews, normalizeNewsItems, syncAiNewsFeeds } from '../../extension/lib/ai-news.js';
import { dayNumber, localDateKey, selectSignals } from '../../extension/lib/daily.js';
import { loadDataset } from '../../extension/lib/dataset.js';
import { releasePolicy } from '../../extension/lib/release-policy.js';
import { defaultSettings } from '../../extension/lib/settings.js';
import { readPreferences, recordCalm, recordSignal } from '../../extension/lib/storage.js';
import { deleteVocabItem, readVocab, recordVocabReview, saveVocabItem } from '../../extension/lib/vocab.js';
import { AiNewsFeed } from './components/AiNewsFeed.jsx';
import { CalmMode } from './components/CalmMode.jsx';
import { HamburgerMenu } from './components/HamburgerMenu.jsx';
import { HistoryDialog } from './components/HistoryDialog.jsx';
import { QuoteCard, attribution } from './components/QuoteCard.jsx';
import { SearchBar } from './components/SearchBar.jsx';
import { SettingsDialog } from './components/SettingsDialog.jsx';
import { Toast } from './components/Toast.jsx';
import { VocabDialog } from './components/VocabDialog.jsx';
import { VocabReviewCard } from './components/VocabReviewCard.jsx';
import { useI18n } from './hooks/useI18n.js';
import { resolveWidgets } from './widgets/registry.js';

const DEFAULT_WIDGETS = [
  {
    id: 'ai-news',
    slot: 'left-feed',
    order: 10,
    isEnabled: () => true,
    Component: AiNewsFeed
  },
  {
    id: 'quote-card',
    slot: 'right-primary',
    order: 10,
    isEnabled: () => true,
    Component: QuoteCard
  },
  {
    id: 'search-bar',
    slot: 'right-tools',
    order: 20,
    isEnabled: ({ settings, releasePolicy: policy }) => Boolean(settings.showSearch && policy.searchApproved),
    Component: SearchBar
  },
  {
    id: 'vocab-review',
    slot: 'right-tools',
    order: 30,
    isEnabled: () => true,
    Component: VocabReviewCard
  }
];

function readSnapshotJson() {
  return fetch(chrome.runtime.getURL('data/ai-news.json')).then(response => response.json());
}

export function App() {
  const { t, lang: browserLanguage, formatDate } = useI18n();
  const today = useMemo(() => localDateKey(), []);
  const formattedDate = useMemo(() => formatDate(today), [formatDate, today]);
  const fallback = useMemo(
    () => ({ text: t('fallbackQuote'), source: t('fallbackAttribution') }),
    [t]
  );

  const [entries, setEntries] = useState([]);
  const [settings, setSettings] = useState(() => defaultSettings(browserLanguage));
  const [installId, setInstallId] = useState(null);
  const [quoteOffset, setQuoteOffset] = useState(0);
  const [calmDone, setCalmDone] = useState(false);
  const [calmActive, setCalmActive] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [vocabOpen, setVocabOpen] = useState(false);
  const [vocab, setVocab] = useState([]);
  const [toastMessage, setToastMessage] = useState('');
  const [loaded, setLoaded] = useState(false);

  const [newsItems, setNewsItems] = useState([]);
  const [newsUpdatedAt, setNewsUpdatedAt] = useState(null);
  const [newsSourceMode, setNewsSourceMode] = useState('snapshot');
  const [activeProvider, setActiveProvider] = useState('all');
  const [activeTopic, setActiveTopic] = useState('all');
  const [syncingNews, setSyncingNews] = useState(false);

  const toastTimerRef = useRef(null);

  const showToast = useCallback(key => {
    clearTimeout(toastTimerRef.current);
    setToastMessage(t(key));
    toastTimerRef.current = setTimeout(() => setToastMessage(''), 2600);
  }, [t]);

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.lang = browserLanguage;
    root.dataset.palette = String(((dayNumber(today) % 5) + 5) % 5);

    let cancelled = false;
    Promise.all([
      loadDataset(chrome.runtime.getURL('data/quotes.json')),
      readPreferences(browserLanguage, releasePolicy.rotationScope),
      loadLocalAiNews(chrome.storage.local, readSnapshotJson),
      readVocab(chrome.storage.local)
    ])
      .then(([data, prefs, aiNews, savedVocab]) => {
        if (cancelled) return;
        setEntries(data);
        setSettings(prefs.settings);
        setInstallId(prefs.installId);
        setCalmDone(prefs.calmDone === today);
        setNewsItems(aiNews.items);
        setNewsUpdatedAt(aiNews.updatedAt);
        setNewsSourceMode(aiNews.source);
        setVocab(savedVocab);
        setLoaded(true);

        const initial = selectSignals(data, prefs.settings, today, prefs.installId, releasePolicy, 0);
        if (initial.length) {
          void recordSignal(today, initial[0].id).catch(() => {});
        }
      })
      .catch(() => {
        if (cancelled) return;
        setLoaded(true);
        showToast('settingsLoadError');
      });

    return () => {
      cancelled = true;
      clearTimeout(toastTimerRef.current);
    };
  }, [browserLanguage, today, showToast]);

  useLayoutEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'system') delete root.dataset.theme;
    else root.dataset.theme = settings.theme;
  }, [settings.theme]);

  const signals = useMemo(() => {
    if (!entries.length) return [fallback];
    const selected = selectSignals(entries, settings, today, installId, releasePolicy, quoteOffset);
    return selected.length ? selected : [fallback];
  }, [entries, settings, today, installId, quoteOffset, fallback]);

  useEffect(() => {
    const handleStorageChange = (changes, areaName) => {
      if (areaName !== 'local' || !changes.vocab) return;
      const next = changes.vocab.newValue;
      setVocab(Array.isArray(next) ? next : []);
    };
    chrome.storage?.onChanged?.addListener(handleStorageChange);
    return () => {
      chrome.storage?.onChanged?.removeListener(handleStorageChange);
    };
  }, []);

  const handleVocabReview = useCallback(async (id, remembered) => {
    try {
      const nextList = await recordVocabReview(id, remembered, today, chrome.storage.local);
      setVocab(nextList);
    } catch {
      showToast('settingsSaveError');
    }
  }, [today, showToast]);

  const handleVocabAdd = useCallback(async entry => {
    try {
      const saved = await saveVocabItem(entry, today, chrome.storage.local);
      setVocab(saved.list);
      showToast('vocabSavedToast');
      return true;
    } catch {
      showToast('settingsSaveError');
      return false;
    }
  }, [today, showToast]);

  const handleVocabDelete = useCallback(async id => {
    try {
      const nextList = await deleteVocabItem(id, chrome.storage.local);
      setVocab(nextList);
    } catch {
      showToast('settingsSaveError');
    }
  }, [showToast]);

  useLayoutEffect(() => {
    if (loaded) {
      performance.mark('freshmind-signal-rendered');
    }
  }, [loaded, signals]);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(
        signals.map(signal => `"${signal.text}" — ${attribution(signal)}`).join('\n')
      );
      showToast('copySuccess');
    } catch {
      showToast('copyError');
    }
  }, [signals, showToast]);

  const handleCalmFinish = useCallback(completed => {
    setCalmActive(false);
    document.getElementById('calm-button')?.focus({ preventScroll: true });
    if (completed) {
      setCalmDone(true);
      recordCalm(localDateKey()).catch(() => showToast('settingsSaveError'));
    }
  }, [showToast]);

  const handleSyncNews = useCallback(async () => {
    if (syncingNews) return;
    setSyncingNews(true);
    try {
      const feedUrl = settings.radar?.feedUrl || DEFAULT_STATIC_FEED_URL;
      const synced = await syncAiNewsFeeds(chrome.storage.local, fetch, readSnapshotJson, feedUrl);
      setNewsItems(synced.items);
      setNewsUpdatedAt(synced.updatedAt);
      setNewsSourceMode(synced.source);
      showToast('aiNewsSynced');
    } catch {
      try {
        const raw = await readSnapshotJson();
        const items = normalizeNewsItems(raw);
        if (items.length > 0) {
          setNewsItems(items);
          setNewsUpdatedAt(typeof raw?.generatedAt === 'string' ? raw.generatedAt : null);
          setNewsSourceMode('snapshot');
          try {
            await chrome.storage?.local?.remove?.('aiNewsCache');
          } catch {
            // Ignore cache clear failure when falling back to snapshot.
          }
        }
      } catch {
        // Keep existing state if snapshot reload also fails.
      }
      showToast('aiNewsSyncError');
    } finally {
      setSyncingNews(false);
    }
  }, [syncingNews, settings.radar?.feedUrl, showToast]);

  const leftWidgets = useMemo(
    () => resolveWidgets(DEFAULT_WIDGETS, { slot: 'left-feed', settings, releasePolicy }),
    [settings]
  );
  const rightPrimaryWidgets = useMemo(
    () => resolveWidgets(DEFAULT_WIDGETS, { slot: 'right-primary', settings, releasePolicy }),
    [settings]
  );
  const rightToolWidgets = useMemo(
    () => resolveWidgets(DEFAULT_WIDGETS, { slot: 'right-tools', settings, releasePolicy }),
    [settings]
  );

  const searchVisible = Boolean(settings.showSearch && releasePolicy.searchApproved);

  return (
    <>
      <div class="page">
        <div id="normal-view">
          <div class="left-column">
            {leftWidgets.map(widget => (
              <widget.Component
                key={widget.id}
                items={newsItems}
                activeProvider={activeProvider}
                onSelectProvider={setActiveProvider}
                activeTopic={activeTopic}
                onSelectTopic={setActiveTopic}
                onSync={handleSyncNews}
                syncing={syncingNews}
                updatedAt={newsUpdatedAt}
                sourceMode={newsSourceMode}
                t={t}
              />
            ))}
          </div>

          <div class="right-column">
            {rightPrimaryWidgets.map(widget => (
              <widget.Component
                key={widget.id}
                signals={signals}
                browserLanguage={browserLanguage}
                fallback={fallback}
                todayKey={today}
                formattedDate={formattedDate}
                calmDone={calmDone}
                onCalmStart={() => setCalmActive(true)}
                onCopy={handleCopy}
                onNext={() => setQuoteOffset(prev => prev + 1)}
                t={t}
              />
            ))}

            <div class="right-tools">
              {rightToolWidgets.map(widget => (
                <widget.Component
                  key={widget.id}
                  visible={searchVisible && !calmActive}
                  vocab={vocab}
                  todayKey={today}
                  onReview={handleVocabReview}
                  onOpenManager={() => setVocabOpen(true)}
                  onError={showToast}
                  t={t}
                />
              ))}
            </div>
          </div>
        </div>

        <CalmMode active={calmActive} onFinish={handleCalmFinish} t={t} />
      </div>

      <HamburgerMenu
        open={menuOpen}
        onToggle={() => setMenuOpen(prev => !prev)}
        onClose={() => setMenuOpen(false)}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenHistory={() => setHistoryOpen(true)}
        onOpenVocab={() => setVocabOpen(true)}
        onSyncNews={handleSyncNews}
        syncing={syncingNews}
        t={t}
      />

      <SettingsDialog
        open={settingsOpen}
        settings={settings}
        browserLanguage={browserLanguage}
        releasePolicy={releasePolicy}
        onClose={() => setSettingsOpen(false)}
        onSaved={next => {
          setSettings(next);
          setQuoteOffset(0);
        }}
        t={t}
      />

      <HistoryDialog
        open={historyOpen}
        entries={entries}
        today={today}
        formatDate={formatDate}
        onClose={() => setHistoryOpen(false)}
        t={t}
      />

      <VocabDialog
        open={vocabOpen}
        vocab={vocab}
        onClose={() => setVocabOpen(false)}
        onAdd={handleVocabAdd}
        onDelete={handleVocabDelete}
        t={t}
      />

      <Toast message={toastMessage} />
    </>
  );
}

