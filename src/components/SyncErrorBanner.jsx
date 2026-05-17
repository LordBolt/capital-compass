import { AlertCircle } from 'lucide-react';

export default function SyncErrorBanner({ message }) {
  if (!message) return null;

  return (
    <section
      className="bg-danger/15 border-b border-danger/30 px-4 py-2 flex items-center justify-center gap-2 text-danger text-xs font-semibold"
      role="alert"
    >
      <AlertCircle size={14} />
      Could not sync: {message}
    </section>
  );
}
