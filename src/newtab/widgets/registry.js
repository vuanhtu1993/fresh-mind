/**
 * Registers a mini-widget definition into a widget list, rejecting duplicates or missing components.
 */
export function registerWidget(widgets, def) {
  if (!def || !def.id || typeof def.Component !== 'function') {
    throw new Error('Invalid widget definition: id and Component are required.');
  }
  if (widgets.some(existing => existing.id === def.id)) {
    throw new Error(`Duplicate widget id: ${def.id}`);
  }
  return [...widgets, def];
}

/**
 * Resolves enabled widgets for a given slot, ordered ascending by `order`.
 */
export function resolveWidgets(widgets, { slot, settings, releasePolicy }) {
  return widgets
    .filter(widget => widget.slot === slot && widget.isEnabled({ settings, releasePolicy }))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

