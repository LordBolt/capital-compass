import { useEffect, useState } from 'react';

/**
 * Tracks visual viewport size/offset so fixed modals stay within the visible
 * area when the iOS virtual keyboard opens.
 */
export function useVisualViewportInset(active) {
  const [inset, setInset] = useState({
    height: null,
    offsetTop: 0,
    keyboard: 0,
  });

  useEffect(() => {
    if (!active || typeof window === 'undefined') return undefined;

    const vv = window.visualViewport;
    if (!vv) return undefined;

    const update = () => {
      const keyboard = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      setInset({
        height: vv.height,
        offsetTop: vv.offsetTop,
        keyboard,
      });
    };

    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    update();

    return () => {
      vv.removeEventListener('resize', update);
      vv.removeEventListener('scroll', update);
    };
  }, [active]);

  return inset;
}
