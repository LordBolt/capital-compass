import { Plus } from 'lucide-react';

/** Centered on the bottom nav border; hidden on md+ (header has New Entry). */
export default function FloatingAddButton({ onClick, label = 'New Entry' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="fab-new-entry fixed z-50 md:hidden flex items-center justify-center w-[var(--fab-size,3.75rem)] h-[var(--fab-size,3.75rem)] rounded-full bg-accent text-[var(--color-accent-fg)] shadow-[0_4px_20px_rgba(0,0,0,0.28)] active:scale-95 transition-transform -translate-x-1/2 left-1/2"
      aria-label={label}
    >
      <Plus size={28} strokeWidth={2.5} />
    </button>
  );
}
