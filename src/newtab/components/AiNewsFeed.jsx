import { AI_PROVIDERS, AI_TOPICS, COMMUNITY_SOURCES, filterNews } from '../../../extension/lib/ai-news.js';

const SOURCE_LABELS = new Map([
  ...AI_PROVIDERS.map(provider => [provider.id, provider.shortLabel]),
  ...COMMUNITY_SOURCES.map(source => [source.id, source.shortLabel])
]);
const TOPIC_LABELS = new Map(AI_TOPICS.map(topic => [topic.id, topic.label]));

function formatNewsDate(isoString) {
  if (!isoString) return '';
  return isoString.slice(0, 10);
}

export function AiNewsFeed({
  items,
  activeProvider,
  onSelectProvider,
  activeTopic,
  onSelectTopic,
  onSync,
  syncing,
  updatedAt,
  sourceMode,
  t
}) {
  const visibleItems = filterNews(items, { provider: activeProvider, topic: activeTopic });
  const statusLabel = updatedAt ? formatNewsDate(updatedAt) : (sourceMode === 'snapshot' ? t('aiNewsSnapshot') : '');

  return (
    <section id="ai-news-feed" class="ai-radar pixel-box" aria-labelledby="ai-news-heading">
      <div class="ai-radar-header">
        <h1 id="ai-news-heading" class="ai-radar-title">{t('aiNewsTitle')}</h1>
        <div class="ai-radar-meta">
          {statusLabel && <span class="ai-source-tag">{statusLabel}</span>}
          <button
            id="ai-news-sync"
            type="button"
            class="ai-sync-btn"
            onClick={onSync}
            disabled={syncing}
          >
            {t('aiNewsSync')}
          </button>
        </div>
      </div>

      <div class="ai-filter-chips" role="group" aria-label={t('aiNewsTitle')}>
        <button
          type="button"
          class="ai-chip"
          data-provider="all"
          aria-pressed={activeProvider === 'all'}
          onClick={() => onSelectProvider('all')}
        >
          {t('aiNewsAll')}
        </button>
        <button
          type="button"
          class="ai-chip"
          data-provider="community"
          aria-pressed={activeProvider === 'community'}
          onClick={() => onSelectProvider('community')}
        >
          {t('aiNewsCommunity')}
        </button>
        <button
          type="button"
          class="ai-chip"
          data-provider="official"
          aria-pressed={activeProvider === 'official'}
          onClick={() => onSelectProvider('official')}
        >
          {t('aiNewsOfficial')}
        </button>
        {AI_PROVIDERS.map(provider => (
          <button
            key={provider.id}
            type="button"
            class="ai-chip"
            data-provider={provider.id}
            aria-pressed={activeProvider === provider.id}
            onClick={() => onSelectProvider(provider.id)}
          >
            {provider.label}
          </button>
        ))}
      </div>

      <div class="ai-topic-chips" role="group" aria-label={t('topicAll')}>
        <button
          type="button"
          class="ai-topic-chip"
          data-topic="all"
          aria-pressed={activeTopic === 'all'}
          onClick={() => onSelectTopic('all')}
        >
          {t('topicAll')}
        </button>
        {AI_TOPICS.map(topic => (
          <button
            key={topic.id}
            type="button"
            class="ai-topic-chip"
            data-topic={topic.id}
            aria-pressed={activeTopic === topic.id}
            onClick={() => onSelectTopic(topic.id)}
          >
            {topic.label}
          </button>
        ))}
      </div>

      {visibleItems.length ? (
        <ul class="ai-news-list">
          {visibleItems.map(item => {
            const badgeKey = item.source || item.provider;
            const metaLine = [item.author, item.engagement].filter(Boolean).join(' · ');
            return (
              <li
                key={item.id}
                class="ai-news-item"
                data-provider={item.provider}
                data-source-type={item.sourceType || 'official'}
                data-source={badgeKey}
                data-topic={item.topic}
              >
                <div class="ai-news-item-top">
                  <div class="ai-news-badges">
                    <span class="ai-badge" data-provider={badgeKey}>
                      {SOURCE_LABELS.get(badgeKey) ?? badgeKey}
                    </span>
                    {item.topic && (
                      <span class="ai-topic-tag" data-topic={item.topic}>
                        {TOPIC_LABELS.get(item.topic) ?? item.topic}
                      </span>
                    )}
                  </div>
                  {item.publishedAt && (
                    <time class="ai-news-date" dateTime={item.publishedAt}>
                      {formatNewsDate(item.publishedAt)}
                    </time>
                  )}
                </div>
                <a
                  class="ai-news-link"
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {item.title}
                </a>
                {metaLine && (
                  <p class="ai-news-meta-line">{metaLine}</p>
                )}
                {item.whyItMatters && (
                  <p class="ai-news-why">{item.whyItMatters}</p>
                )}
                {item.counterTake && (
                  <p class="ai-news-counter">
                    <span class="ai-news-counter-label">{t('aiNewsCounterTake')}:</span>{' '}
                    {item.counterTake}
                  </p>
                )}
                {item.summary && <p class="ai-news-summary">{item.summary}</p>}
              </li>
            );
          })}
        </ul>
      ) : (
        <p class="ai-news-empty">{t('aiNewsEmpty')}</p>
      )}
    </section>
  );
}
