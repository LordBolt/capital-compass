import { Plus } from 'lucide-react';

/** Sits on the tab bar seam — centered between Overview and Ledger, slightly above tab labels. */
export default function FloatingAddButton({ onClick, label = 'New entry' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="fixed z-50 md:hidden flex items-center justify-center w-[3.75rem] h-[3.75rem] rounded-full bg-accent text-[var(--color-accent-fg)] shadow-[0_4px_20px_rgba(0,0,0,0.28)] active:scale-95 transition-transform -translate-x-1/2"
      style={{
        left: '50%',
        bottom: 'calc(env(safe-area-inset-bottom, 0px) + 2.125rem)',
      }}
      aria-label={label}
    >
      <Plus size={28} strokeWidth={2.5} />
    </button>
  );
}
