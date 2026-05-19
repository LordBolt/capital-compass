import { CloudUpload, Loader2 } from 'lucide-react';

export default function PendingSyncBanner({ count, onRetry, isRetrying }) {
  if (count <= 0) return null;

  return (
    <section
      className="border-b border-accent/30 px-4 py-2.5 flex items-center justify-between gap-3"
      style={{ backgroundColor: 'var(--color-accent-soft)' }}
      role="status"
    >
      <section className="flex items-center gap-2 min-w-0">
        {isRetrying ? (
          <Loader2 size={14} className="text-accent shrink-0 animate-spin" />
        ) : (
          <CloudUpload size={14} className="text-accent shrink-0" />
        )}
        <p className="text-xs font-semibold text-textMain truncate">
          {count} change{count === 1 ? '' : 's'} waiting to sync
        </p>
      </section>
      <button
        type="button"
        onClick={onRetry}
        disabled={isRetrying}
        className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold bg-accent text-[var(--color-accent-fg)] disabled:opacity-50"
      >
        {isRetrying ? 'Syncing…' : 'Retry'}
      </button>
    </section>
  );
}
