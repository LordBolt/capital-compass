import { useCallback, useRef, useState } from 'react';

const THRESHOLD = 72;
const MAX_PULL = 96;

export function usePullToRefresh({ onRefresh, enabled = true }) {
  const [pullDistance, setPullDistance] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const startY = useRef(0);
  const tracking = useRef(false);
  const distanceRef = useRef(0);

  const onTouchStart = useCallback(
    (e) => {
      if (!enabled || isRefreshing) return;
      const scrollRoot = document.scrollingElement ?? document.documentElement;
      if (scrollRoot.scrollTop > 4) return;
      startY.current = e.touches[0].clientY;
      tracking.current = true;
    },
    [enabled, isRefreshing],
  );

  const onTouchMove = useCallback(
    (e) => {
      if (!tracking.current || isRefreshing) return;
      const dy = e.touches[0].clientY - startY.current;
      if (dy > 0) {
        const dist = Math.min(dy * 0.45, MAX_PULL);
        distanceRef.current = dist;
        setPullDistance(dist);
        if (dy > 12) e.preventDefault();
      } else {
        distanceRef.current = 0;
        setPullDistance(0);
        tracking.current = false;
      }
    },
    [isRefreshing],
  );

  const onTouchEnd = useCallback(async () => {
    if (!tracking.current) return;
    tracking.current = false;
    const dist = distanceRef.current;
    if (dist >= THRESHOLD && !isRefreshing) {
      setIsRefreshing(true);
      setPullDistance(THRESHOLD);
      try {
        await onRefresh?.();
      } finally {
        setIsRefreshing(false);
        distanceRef.current = 0;
        setPullDistance(0);
      }
    } else {
      distanceRef.current = 0;
      setPullDistance(0);
    }
  }, [isRefreshing, onRefresh]);

  const onTouchCancel = useCallback(() => {
    tracking.current = false;
    distanceRef.current = 0;
    setPullDistance(0);
  }, []);

  return {
    pullDistance,
    isRefreshing,
    isTriggered: pullDistance >= THRESHOLD,
    handlers: { onTouchStart, onTouchMove, onTouchEnd, onTouchCancel },
  };
}
