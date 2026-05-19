import { WifiOff } from 'lucide-react';

export default function OfflineBanner() {
  return (
    <section
      className="border-b border-warning px-4 py-2.5 flex items-center justify-center gap-2 text-warning text-xs font-semibold"
      style={{ backgroundColor: 'var(--color-card)' }}
      role="status"
    >
      <WifiOff size={14} />
      You are offline. Entries save on this device and sync when you are back online.
    </section>
  );
}
