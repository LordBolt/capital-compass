import { formatLastSync } from '../utils/formatSyncTime';

export default function SyncStatusLine({
  lastSyncAt,
  pendingCount,
  isOnline,
  onSync,
  isSyncing,
}) {
  const syncText = formatLastSync(lastSyncAt);
  const showSyncNow = pendingCount > 0 || !isOnline;

  return (
    <p className="text-center text-[11px] text-textSubtle font-medium -mt-1 pb-1 px-4">
      {syncText}
      {pendingCount > 0 && (
        <span>
          {' '}
          · {pendingCount} pending
        </span>
      )}
      {!isOnline && pendingCount === 0 && <span> · Offline</span>}
      {showSyncNow && (
        <span>
          {' '}
          ·{' '}
          <button
            type="button"
            onClick={onSync}
            disabled={isSyncing}
            className="text-accent font-semibold disabled:opacity-50"
          >
            {isSyncing ? 'Syncing…' : 'Sync now'}
          </button>
        </span>
      )}
    </p>
  );
}
