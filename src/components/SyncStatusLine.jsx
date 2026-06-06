import { formatLastSync } from '../utils/formatSyncTime';

export default function SyncStatusLine({
  lastSyncAt,
  pendingCount,
  isOnline,
  syncError,
  onSync,
  isSyncing,
}) {
  const syncText = formatLastSync(lastSyncAt);
  const showSyncNow = pendingCount > 0 || !isOnline;
  const parts = [];

  if (!isOnline) parts.push('Offline');
  if (syncError) parts.push(syncError);
  else if (pendingCount > 0) parts.push(`${pendingCount} pending`);
  else parts.push(syncText);

  return (
    <p className="text-center money-caption text-textSubtle font-medium pt-2 pb-2 px-4">
      {parts.join(' · ')}
      {showSyncNow && (
        <>
          {' · '}
          <button
            type="button"
            onClick={onSync}
            disabled={isSyncing}
            className="text-accent font-semibold disabled:opacity-50"
          >
            {isSyncing ? 'Syncing…' : 'Sync Now'}
          </button>
        </>
      )}
    </p>
  );
}
