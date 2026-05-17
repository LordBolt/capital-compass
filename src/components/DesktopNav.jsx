export default function DesktopNav({ active, onChange }) {
  const tabs = [
    { id: 'home', label: 'Overview' },
    { id: 'ledger', label: 'Ledger' },
  ];

  return (
    <section className="hidden md:flex justify-center mb-6 w-full">
      <nav
        className="segment-track inline-flex p-1 rounded-xl"
        aria-label="Views"
      >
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
    </section>
  );
}
