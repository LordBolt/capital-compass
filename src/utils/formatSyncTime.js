export function formatLastSync(timestamp) {
  if (!timestamp) return 'Not synced yet';
  const diff = Date.now() - timestamp;
  if (diff < 15_000) return 'Synced just now';
  if (diff < 60_000) return `Synced ${Math.floor(diff / 1000)}s ago`;
  if (diff < 3_600_000) return `Synced ${Math.floor(diff / 60_000)}m ago`;
  if (diff < 86_400_000) return `Synced ${Math.floor(diff / 3_600_000)}h ago`;
  return `Synced ${new Date(timestamp).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })}`;
}
