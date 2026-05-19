import { Plus } from 'lucide-react';

export default function FloatingAddButton({ onClick, label = 'New entry' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="fixed z-50 md:hidden flex items-center justify-center w-14 h-14 rounded-full bg-accent text-[var(--color-accent-fg)] shadow-lg active:scale-95 transition-transform"
      style={{
        right: 'max(1rem, env(safe-area-inset-right, 0px))',
        bottom: 'calc(4.25rem + env(safe-area-inset-bottom, 0px))',
      }}
      aria-label={label}
    >
      <Plus size={26} strokeWidth={2.5} />
    </button>
  );
}
