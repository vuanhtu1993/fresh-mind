import { useLayoutEffect, useRef, useState } from 'preact/hooks';

/**
 * Computes the remaining countdown and breath phase for the 60s calm mode.
 */
export function computeCalmState(elapsedMs) {
  const elapsed = Math.max(0, elapsedMs);
  if (elapsed >= 60_000) {
    return { completed: true, countdown: '0:00', breathKey: 'breathOut' };
  }
  const remaining = Math.ceil((60_000 - elapsed) / 1000);
  const minutes = Math.floor(remaining / 60);
  const seconds = String(remaining % 60).padStart(2, '0');
  const breathKey = elapsed % 10_000 < 4000 ? 'breathIn' : 'breathOut';
  return {
    completed: false,
    countdown: `${minutes}:${seconds}`,
    breathKey
  };
}

export function CalmMode({ active, onFinish, t }) {
  const [state, setState] = useState(() => computeCalmState(0));
  const exitRef = useRef(null);
  const startedRef = useRef(null);

  useLayoutEffect(() => {
    if (!active) {
      document.body.classList.remove('calming');
      startedRef.current = null;
      return undefined;
    }

    startedRef.current = Date.now();
    document.body.classList.add('calming');
    setState(computeCalmState(0));
    exitRef.current?.focus({ preventScroll: true });

    const tick = () => {
      if (startedRef.current === null) return;
      const next = computeCalmState(Date.now() - startedRef.current);
      if (next.completed) {
        onFinish(true);
        return;
      }
      setState(next);
    };

    const timer = setInterval(tick, 100);
    const onKeyDown = event => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onFinish(false);
      }
    };
    const onVisibility = () => {
      if (!document.hidden) tick();
    };

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      clearInterval(timer);
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('visibilitychange', onVisibility);
      document.body.classList.remove('calming');
      startedRef.current = null;
    };
  }, [active, onFinish]);

  return (
    <section id="calm-view" class="calm" aria-labelledby="calm-heading" hidden={!active}>
      <h2 id="calm-heading" class="sr-only">{t('calmStart')}</h2>
      <div class="breath-visual" aria-hidden="true">
        <div id="breath-circle"></div>
      </div>
      <p id="breath-label" role="status">{t(state.breathKey)}</p>
      <p id="calm-countdown" role="timer" aria-live="off" aria-label={t('calmTimeRemaining')}>
        {state.countdown}
      </p>
      <button ref={exitRef} id="calm-exit" type="button" onClick={() => onFinish(false)}>
        {t('calmExit')}
      </button>
    </section>
  );
}

