import { AlertCircle } from 'lucide-react';

export default function SyncErrorBanner({ message }) {
  if (!message) return null;

  return (
    <section
      className="border-b-2 border-danger px-4 py-2.5 flex items-center justify-center gap-2 text-danger text-xs font-semibold"
      style={{ backgroundColor: 'var(--color-card)' }}
      role="alert"
    >
      <AlertCircle size={14} />
      Could not sync: {message}
    </section>
  );
}
