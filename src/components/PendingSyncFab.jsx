import { CloudUpload, Loader2 } from 'lucide-react';

export default function PendingSyncFab({ count, onSync, isSyncing }) {
  if (count <= 0) return null;

  return (
    <button
      type="button"
      onClick={onSync}
      disabled={isSyncing}
      className="fixed z-[55] flex items-center gap-2 pl-3 pr-4 py-2.5 rounded-full border border-accent/40 bg-cardBg shadow-lg text-sm font-bold text-textMain active:scale-[0.98] disabled:opacity-60"
      style={{
        left: 'max(1rem, env(safe-area-inset-left, 0px))',
        bottom: 'calc(4.25rem + env(safe-area-inset-bottom, 0px))',
      }}
      aria-label={`Sync ${count} pending changes`}
    >
      {isSyncing ? (
        <Loader2 size={18} className="text-accent animate-spin" />
      ) : (
        <CloudUpload size={18} className="text-accent" />
      )}
      <span className="tabular-nums">{count}</span>
    </button>
  );
}
