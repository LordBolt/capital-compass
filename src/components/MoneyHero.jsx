import { fmt } from '../utils';

export default function MoneyHero({
  currency,
  mask,
  netSavings,
  totalInflow,
  totalSpent,
  monthLabel,
}) {
  return (
    <article className="surface-card overflow-hidden w-full">
      <section className="px-4 pt-4 pb-3 text-center">
        <p className="text-xs text-textMuted mb-2">{monthLabel}</p>
        <p className="text-[13px] text-textMuted">Available</p>
        <p className="money-display mt-0.5 text-[2rem] sm:text-[2.25rem] font-semibold text-textMain leading-tight tracking-tight">
          {currency}
          {mask(fmt(netSavings))}
        </p>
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
