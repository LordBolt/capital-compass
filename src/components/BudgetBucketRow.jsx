import { ChevronRight } from 'lucide-react';

export default function BudgetBucketRow({
  name,
  color,
  statusLabel,
  headline,
  headlineTone = 'default',
  metaLine,
  footnote,
  percent = 0,
  onClick,
  showChevron = true,
}) {
  const capped = Math.max(0, Math.min(percent, 100));
  const headlineClass =
    headlineTone === 'danger'
      ? 'text-danger'
      : headlineTone === 'success'
        ? 'text-success'
        : 'text-textMain';
  const statusClass =
    headlineTone === 'danger' ? 'text-danger' : 'text-textSubtle';

  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full px-4 py-3.5 flex items-center gap-3 text-left active:bg-fill/30 transition-colors"
      aria-label={`View ${name} in ledger`}
    >
      <section className="flex-1 min-w-0">
        <section className="mb-1.5">
          <span className="flex items-center gap-2 text-sm font-semibold text-textMain min-w-0">
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ backgroundColor: color }}
              aria-hidden
            />
            <span className="truncate">{name}</span>
          </span>
          {statusLabel && (
            <p className={`text-[10px] font-semibold uppercase tracking-wide mt-1 pl-[18px] ${statusClass}`}>
              {statusLabel}
            </p>
          )}
        </section>

        <section className="flex items-baseline justify-between gap-3 mb-2">
          <p className={`text-base font-semibold tabular-nums ${headlineClass}`}>{headline}</p>
          {metaLine && (
            <p className="text-[11px] text-textMuted tabular-nums text-right leading-snug">{metaLine}</p>
          )}
        </section>

        {footnote && (
          <p className="text-[11px] text-textSubtle mb-2 tabular-nums leading-snug">{footnote}</p>
        )}

        <span className="h-2 w-full bg-fill rounded-full block overflow-hidden">
          <span
            className="h-full block rounded-full transition-[width] duration-500 ease-out"
            style={{ width: `${capped}%`, backgroundColor: color }}
          />
        </span>
      </section>

      {showChevron && (
        <ChevronRight
          size={18}
          className="text-textSubtle shrink-0 opacity-35"
          aria-hidden
        />
      )}
    </button>
  );
}
