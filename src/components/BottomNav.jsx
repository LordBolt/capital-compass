import { Home, List } from 'lucide-react';
import { APP_VIEWS } from '../navViews';

const TAB_ICONS = {
  home: Home,
  ledger: List,
};

export default function BottomNav({ active, onChange }) {
  return (
    <nav
      className="fixed bottom-0 inset-x-0 z-40 border-t border-navBorder bg-bgDeep/95 backdrop-blur-2xl safe-bottom md:hidden"
      aria-label="Main navigation"
    >
      <section className="grid grid-cols-2 max-w-lg mx-auto h-[52px]">
        {APP_VIEWS.map(({ id, label }) => {
          const Icon = TAB_ICONS[id];
          const selected = active === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChange(id)}
              className={`flex flex-col items-center justify-center gap-0.5 w-full h-full money-caption font-semibold transition-colors ${
                selected ? 'text-accent' : 'text-textMuted'
              }`}
            >
              <Icon size={20} strokeWidth={selected ? 2.25 : 1.75} />
              <span className="leading-none">{label}</span>
            </button>
          );
        })}
      </section>
    </nav>
  );
}
