import { fmt } from '../utils';
import { calcSpendRatio } from '../utils/financeMath';

export default function MoneyHero({
  currency,
  mask,
  isPrivate = false,
  netSavings,
  totalInflow,
  totalSpent,
  monthLabel,
}) {
  const spendRatio = calcSpendRatio(totalInflow, totalSpent);
  const isNegative = netSavings < 0;
  const isZero = netSavings === 0;
  const barPct = spendRatio === null ? 0 : Math.min(100, Math.max(0, spendRatio));
  const barOver = spendRatio !== null && spendRatio > 100;

  const balanceClass = isNegative
    ? 'text-danger'
    : isZero
      ? 'text-textMuted'
      : 'text-textMain';

  return (
    <article className="surface-card overflow-hidden w-full">
      <section className="px-4 pt-4 pb-3 text-center">
        <p className="text-xs text-textMuted mb-2">{monthLabel}</p>
        <p className="text-[13px] text-textMuted">
          {isNegative ? 'Over Spent' : 'Left This Month'}
        </p>
        <p
          className={`money-display mt-0.5 text-[2rem] sm:text-[2.25rem] font-semibold leading-tight tracking-tight ${balanceClass}`}
        >
          {currency}
          {mask(fmt(netSavings))}
        </p>

        {!isPrivate && spendRatio !== null && totalInflow > 0 && (
          <section className="mt-3 px-1">
            <span className="h-1 w-full max-w-[12rem] mx-auto bg-fill rounded-full block overflow-hidden">
              <span
                className={`h-full block rounded-full transition-[width] duration-500 ease-out ${
                  barOver ? 'bg-danger/70' : 'bg-accent/55'
                }`}
                style={{ width: `${barPct}%` }}
              />
            </span>
            <p className="text-[11px] text-textSubtle mt-1.5 tabular-nums">
              {fmt(spendRatio)}% of income spent
            </p>
          </section>
        )}
      </section>

      <section className="grid grid-cols-2 border-t border-glassBorder">
        <section className="px-3 py-3 text-center border-r border-glassBorder">
          <p className="text-[11px] text-textMuted mb-0.5">In</p>
          <p className="money-display text-base font-semibold text-success">
            {currency}
            {mask(fmt(totalInflow))}
          </p>
        </section>
        <section className="px-3 py-3 text-center">
          <p className="text-[11px] text-textMuted mb-0.5">Out</p>
          <p className="money-display text-base font-semibold text-textMain">
            {currency}
            {mask(fmt(totalSpent))}
          </p>
        </section>
      </section>
    </article>
  );
}
