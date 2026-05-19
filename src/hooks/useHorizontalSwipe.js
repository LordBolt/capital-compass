import { useRef, useCallback } from 'react';

const SWIPE_MIN_PX = 56;
const SWIPE_MAX_VERTICAL_RATIO = 0.75;

/**
 * Horizontal swipe on touch devices (overview ↔ ledger).
 * Ignores mostly-vertical gestures so scrolling still works.
 */
export function useHorizontalSwipe({ onSwipeLeft, onSwipeRight, enabled = true }) {
  const startRef = useRef(null);

  const onTouchStart = useCallback(
    (e) => {
      if (!enabled || e.touches.length !== 1) return;
      const t = e.touches[0];
      startRef.current = { x: t.clientX, y: t.clientY };
    },
    [enabled],
  );

  const onTouchEnd = useCallback(
    (e) => {
      if (!enabled || !startRef.current) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - startRef.current.x;
      const dy = t.clientY - startRef.current.y;
      startRef.current = null;

      if (Math.abs(dx) < SWIPE_MIN_PX) return;
      if (Math.abs(dy) > Math.abs(dx) * SWIPE_MAX_VERTICAL_RATIO) return;

      if (dx < 0) onSwipeLeft?.();
      else onSwipeRight?.();
    },
    [enabled, onSwipeLeft, onSwipeRight],
  );

  const onTouchCancel = useCallback(() => {
    startRef.current = null;
  }, []);

  return { onTouchStart, onTouchEnd, onTouchCancel };
}
