import { formatLastSync } from '../utils/formatSyncTime';

export default function SyncStatusLine({ lastSyncAt, pendingCount, isOnline }) {
  const syncText = formatLastSync(lastSyncAt);
  const pending =
    pendingCount > 0
      ? ` · ${pendingCount} pending`
      : !isOnline
        ? ' · Offline'
        : '';

  return (
    <p className="text-center text-[11px] text-textSubtle font-medium -mt-1 pb-1 px-4">
      {syncText}
      {pending}
    </p>
  );
}
