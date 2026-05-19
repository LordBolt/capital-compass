import { Loader2 } from 'lucide-react';

export default function PullToRefreshIndicator({ pullDistance, isRefreshing, isTriggered }) {
  if (pullDistance <= 0 && !isRefreshing) return null;

  return (
    <section
      className="flex items-center justify-center overflow-hidden transition-[height] duration-150"
      style={{ height: isRefreshing ? 44 : pullDistance }}
      aria-hidden
    >
      <section className="flex items-center gap-2 text-xs font-semibold text-textMuted py-2">
        {isRefreshing ? (
          <>
            <Loader2 size={16} className="animate-spin text-accent" />
            Syncing…
          </>
        ) : (
          <span>{isTriggered ? 'Release to sync' : 'Pull to sync'}</span>
        )}
      </section>
    </section>
  );
}
