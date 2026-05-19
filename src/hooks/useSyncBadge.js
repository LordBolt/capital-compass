import { useEffect } from 'react';

export function useSyncBadge(pendingCount) {
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('setAppBadge' in navigator)) return undefined;

    if (pendingCount > 0) {
      navigator.setAppBadge(pendingCount).catch(() => {});
    } else if ('clearAppBadge' in navigator) {
      navigator.clearAppBadge().catch(() => {});
    }

    return () => {
      if ('clearAppBadge' in navigator) {
        navigator.clearAppBadge().catch(() => {});
      }
    };
  }, [pendingCount]);
}
