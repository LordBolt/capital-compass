import { CAT_COLORS, SAVINGS_BUCKET_HINT, SAVINGS_CATEGORY } from '../constants';
import { fmt } from '../utils';

export default function SavingsBucketRow({
  savingsStats,
  totalSaved,
  currency,
  mask,
  onTap,
  compact = false,
}) {
  if (savingsStats) {
    const capped = Math.max(0, Math.min(savingsStats.percent, 100));
    const toGo = Math.max(savingsStats.remaining, 0);

    return (
      <button
        type="button"
        onClick={onTap}
        className={`w-full text-left ${compact ? 'rounded-xl -mx-1 px-1 py-1 active:bg-fill/30' : 'surface-card px-4 py-3 active:opacity-80'} transition-opacity`}
      >
        <section className="flex items-start justify-between gap-3 mb-2">
          <section className="min-w-0">
            <span className="flex items-center gap-2 text-sm font-semibold text-textMain">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: CAT_COLORS[SAVINGS_CATEGORY] }}
                aria-hidden
              />
              {SAVINGS_CATEGORY}
            </span>
            {!compact && (
              <p className="text-[11px] text-textSubtle mt-0.5 leading-snug">
                {SAVINGS_BUCKET_HINT}
              </p>
            )}
          </section>
          <span
            className={`text-sm font-medium tabular-nums shrink-0 ${
              savingsStats.goalMet ? 'text-success' : 'text-textMuted'
            }`}
          >
            {savingsStats.goalMet
              ? 'Goal Met'
              : `${currency}${mask(fmt(toGo))} to go`}
          </span>
        </section>
        <span className={`${compact ? 'h-3' : 'h-1.5'} w-full bg-fill rounded-full block overflow-hidden`}>
          <span
            className="h-full block rounded-full transition-[width] duration-500 ease-out"
            style={{
              width: `${capped}%`,
              backgroundColor: CAT_COLORS[SAVINGS_CATEGORY],
            }}
          />
        </span>
        <p className="text-xs text-textMuted mt-1.5 tabular-nums">
          {currency}
          {mask(fmt(savingsStats.spent))} of {currency}
          {mask(fmt(savingsStats.limit))} saved
          {!compact && <span className="text-accent ml-1">· View in Ledger</span>}
        </p>
      </button>
    );
  }

  if (totalSaved > 0) {
    return (
      <button
        type="button"
        onClick={onTap}
        className={`w-full text-left ${compact ? 'rounded-xl -mx-1 px-1 py-2 active:bg-fill/30' : 'surface-card px-4 py-3 active:opacity-80'}`}
      >
        <section className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-2 text-sm font-semibold text-textMain">
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: CAT_COLORS[SAVINGS_CATEGORY] }}
              aria-hidden
            />
            {SAVINGS_CATEGORY}
          </span>
          <span className="text-sm font-medium text-success tabular-nums">
            {currency}
            {mask(fmt(totalSaved))} saved
          </span>
        </section>
        <p className="text-[11px] text-textSubtle mt-1">
          Set a Savings limit to track your monthly goal
        </p>
      </button>
    );
  }

  return null;
}
