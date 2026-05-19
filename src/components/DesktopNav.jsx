import { Plus } from 'lucide-react';

export default function DesktopNav({ active, onChange, onNewEntry }) {
  const tabs = [
    { id: 'home', label: 'Overview' },
    { id: 'ledger', label: 'Ledger' },
  ];

  return (
    <section className="hidden md:flex items-center justify-center gap-4 mb-6 w-full">
      <nav className="segment-track inline-flex p-1 rounded-xl" aria-label="Views">
        {tabs.map(({ id, label }) => {
          const selected = active === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChange(id)}
              className={`segment-item min-w-[7.5rem] min-h-[40px] px-5 rounded-lg text-sm font-semibold transition-colors ${
                selected ? 'segment-item--active' : ''
              }`}
            >
              {label}
            </button>
          );
        })}
      </nav>
      {onNewEntry && (
        <button type="button" onClick={onNewEntry} className="btn-primary px-5 py-2.5 text-sm gap-2">
          <Plus size={18} strokeWidth={2.25} />
          New entry
        </button>
      )}
    </section>
  );
}
