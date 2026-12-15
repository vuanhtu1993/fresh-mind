import { expect, it } from 'vitest';
import { createTranslator } from '../../src/newtab/hooks/useI18n.js';
import { registerWidget, resolveWidgets } from '../../src/newtab/widgets/registry.js';

it('filters and orders enabled widgets by slot and priority', () => {
  const list = [
    { id: 'search', slot: 'right-tools', order: 20, isEnabled: ({ settings, releasePolicy }) => settings.showSearch && releasePolicy.searchApproved, Component: () => null },
    { id: 'ai-news', slot: 'left-feed', order: 10, isEnabled: () => true, Component: () => null },
    { id: 'quote', slot: 'right-primary', order: 10, isEnabled: () => true, Component: () => null }
  ];
  expect(resolveWidgets(list, {
    slot: 'right-tools',
    settings: { showSearch: false },
    releasePolicy: { searchApproved: true }
  }).map(w => w.id)).toEqual([]);

  expect(resolveWidgets(list, {
    slot: 'left-feed',
    settings: {},
    releasePolicy: {}
  }).map(w => w.id)).toEqual(['ai-news']);
});

it('rejects duplicate widget ids on registration', () => {
  const base = [{ id: 'ai-news', slot: 'left-feed', order: 10, isEnabled: () => true, Component: () => null }];
  expect(() => registerWidget(base, { ...base[0] })).toThrow(/Duplicate widget id/);
});

it('translates keys and formats UTC date keys safely', () => {
  const { t, formatDate } = createTranslator({ getMessage: k => `msg:${k}`, getUILanguage: () => 'en-US' });
  expect(t('appName')).toBe('msg:appName');
  expect(formatDate('2030-06-10')).toContain('2030');
});

