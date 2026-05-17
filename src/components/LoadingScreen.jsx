import { Compass } from 'lucide-react';

export default function LoadingScreen({ message = 'Syncing vault…' }) {
  return (
    <section className="min-h-screen bg-bgDeep flex flex-col items-center justify-center gap-4 p-6">
      <span className="w-14 h-14 rounded-2xl bg-accentIndigo/15 border border-accentIndigo/30 flex items-center justify-center animate-pulse">
        <Compass className="text-accentIndigo" size={28} />
      </span>
      <p className="text-sm font-semibold text-textMuted tracking-wide">{message}</p>
    </section>
  );
}
