import { Compass } from 'lucide-react';

export default function LoadingScreen({ message = 'Syncing Vault…' }) {
  return (
    <section className="min-h-screen bg-bgDeep flex flex-col items-center justify-center gap-4 p-6">
      <span
        className="w-14 h-14 rounded-2xl border flex items-center justify-center animate-pulse"
        style={{ background: 'var(--color-accent-soft)', borderColor: 'var(--color-border)' }}
      >
        <Compass className="text-accent" size={28} strokeWidth={2} />
      </span>
      <p className="text-sm font-semibold text-textMuted tracking-wide">{message}</p>
    </section>
  );
}
