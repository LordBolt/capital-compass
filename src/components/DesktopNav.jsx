import { APP_VIEWS } from '../navViews';

export default function DesktopNav({ active, onChange }) {
  return (
    <section className="hidden md:flex items-center justify-center mb-6 w-full">
      <nav className="segment-track inline-flex flex-wrap justify-center p-1 rounded-xl gap-0.5" aria-label="Views">
        {APP_VIEWS.map(({ id, label }) => {
          const selected = active === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChange(id)}
              className={`segment-item min-w-[5.5rem] min-h-[40px] px-5 rounded-lg text-sm font-semibold transition-colors ${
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
