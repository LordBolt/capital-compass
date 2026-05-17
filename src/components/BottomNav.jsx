import { LayoutGrid, List } from 'lucide-react';

const TABS = [
  { id: 'home', label: 'Overview', icon: LayoutGrid },
  { id: 'ledger', label: 'Ledger', icon: List },
];

export default function BottomNav({ active, onChange }) {
  return (
    <nav
      className="fixed bottom-0 inset-x-0 z-40 border-t border-glassBorder bg-cardBg/90 backdrop-blur-2xl safe-bottom md:hidden"
      aria-label="Main navigation"
    >
      <section className="grid grid-cols-2 max-w-lg mx-auto h-[52px]">
        {TABS.map(({ id, label, icon: Icon }) => {
          const selected = active === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChange(id)}
              className={`flex flex-col items-center justify-center gap-0.5 w-full h-full text-[11px] font-semibold transition-colors ${
                selected ? 'text-accent' : 'text-textMuted'
              }`}
            >
              <Icon size={21} strokeWidth={selected ? 2.25 : 1.75} />
              <span className="leading-none">{label}</span>
            </button>
          );
        })}
      </section>
    </nav>
  );
}
