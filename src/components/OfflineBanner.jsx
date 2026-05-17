import { WifiOff } from 'lucide-react';

export default function OfflineBanner() {
  return (
    <section
      className="bg-warning/15 border-b border-warning/30 px-4 py-2 flex items-center justify-center gap-2 text-warning text-xs font-semibold"
      role="status"
    >
      <WifiOff size={14} />
      You are offline. Changes will sync when you are back online.
    </section>
  );
}
