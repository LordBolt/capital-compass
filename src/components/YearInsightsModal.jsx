import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { CAT_COLORS, EXPENSE_CATEGORIES, MONTH_NAMES } from '../constants';
import { fmt } from '../utils';
import {
  calcYearCategoryTotals,
  calcYearHighlights,
  calcYearMonthSummaries,
} from '../utils/yearStats';
import { useBackAwareClose, useRegisterBackClose } from '../context/BackStackContext';
import ModalShell from './ui/ModalShell';

const SECTION_LABEL = 'text-[11px] font-bold text-textMuted uppercase tracking-wide';
const MONTH_INITIALS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];

function netSavingsClass(net) {
  if (net > 0) return 'text-success';
  if (net < 0) return 'text-danger';
  return 'text-textMuted';
}

function formatNetLine(currency, mask, net) {
  const prefix = net > 0 ? '+' : net < 0 ? '−' : '';
  const amount = mask(fmt(Math.abs(net)));
  return `${prefix}${currency}${amount}`;
}

function HighlightCard({ label, monthName, value, valueClassName, variant = 'neutral' }) {
  const variantClass =
    variant === 'positive'
      ? 'insight-highlight--positive'
      : variant === 'spent'
        ? 'insight-highlight--spent'
        : '';

  return (
    <article className={`surface-card insight-highlight ${variantClass} p-3.5 min-h-[5.25rem] flex flex-col`}>
      <p className="text-xs font-bold text-textMuted uppercase tracking-wide">{label}</p>
      <section className="mt-auto pt-3 flex items-end justify-between gap-3 w-full">
        <p className="text-sm font-semibold text-textMain">{monthName}</p>
        <p className={`money-display text-base font-semibold tabular-nums text-right shrink-0 ${valueClassName}`}>
          {value}
        </p>
      </section>
    </article>
  );
}

function MonthlySpendChart({
  monthSummaries,
  currency,
  mask,
  viewYear,
  selectedMonth,
  selectedYear,
  onSelectMonth,
  onClose,
}) {
  const maxSpent = Math.max(...monthSummaries.map((m) => m.totalSpent), 1);

  return (
    <article className="surface-card p-4">
      <section className="flex items-end gap-1 h-[7.5rem]" aria-label="Monthly spending chart">
        {monthSummaries.map((m) => {
          const heightPct =
            m.totalSpent > 0 ? Math.max(10, (m.totalSpent / maxSpent) * 100) : 0;
          const isSelected = viewYear === selectedYear && m.monthIndex === selectedMonth;
          const monthLabel = MONTH_NAMES[m.monthIndex];

          return (
            <button
              key={m.monthIndex}
              type="button"
              onClick={() => {
                onSelectMonth(m.monthIndex, viewYear);
                onClose();
              }}
              className="group flex-1 flex flex-col items-center justify-end gap-1.5 min-w-0 h-full"
              aria-label={`${monthLabel}: ${currency}${mask(fmt(m.totalSpent))} spent`}
            >
              <span
                className={`w-full max-w-[1.75rem] mx-auto rounded-t-md transition-all ${
                  isSelected
                    ? 'bg-accent shadow-[0_0_0_1px_var(--color-accent)]'
                    : m.totalSpent > 0
                      ? 'bg-accent/40 group-active:bg-accent/55'
                      : 'bg-fill'
                }`}
                style={{ height: m.totalSpent > 0 ? `${heightPct}%` : '3px' }}
              />
              <span
                className={`text-[10px] font-bold leading-none ${
                  isSelected ? 'text-accent' : 'text-textMuted'
                }`}
              >
                {MONTH_INITIALS[m.monthIndex]}
              </span>
            </button>
          );
        })}
      </section>
    </article>
  );
}

export default function YearInsightsModal({
  isOpen,
  onClose,
  vault,
  selectedMonth,
  selectedYear,
  onSelectMonth,
  mask,
}) {
  const [viewYear, setViewYear] = useState(selectedYear);

  const close = useBackAwareClose(onClose);
  useRegisterBackClose(isOpen, onClose);

  useEffect(() => {
    if (isOpen) setViewYear(selectedYear);
  }, [isOpen, selectedYear]);

  const monthSummaries = useMemo(
    () => calcYearMonthSummaries(vault.expenses, vault.monthlyConfigs, viewYear),
    [vault.expenses, vault.monthlyConfigs, viewYear],
  );

  const categoryYear = useMemo(
    () => calcYearCategoryTotals(vault.expenses, viewYear),
    [vault.expenses, viewYear],
  );

  const highlights = useMemo(() => calcYearHighlights(monthSummaries), [monthSummaries]);

  if (!isOpen) return null;

  const yearNet = monthSummaries.reduce((s, m) => s + m.netSavings, 0);
  const yearSpent = monthSummaries.reduce((s, m) => s + m.totalSpent, 0);
  const hasAnyData = highlights.activeCount > 0;
  const heaviestMonth = highlights.heaviest
    ? monthSummaries[highlights.heaviest.monthIndex]
    : null;

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Year Insights"
      subtitle="Tap a bar to open that month"
      size="lg"
    >
      <section className="space-y-5">
        <section className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setViewYear((y) => y - 1)}
            className="w-9 h-9 flex items-center justify-center rounded-full text-textMuted active:bg-fill"
            aria-label="Previous year"
          >
            <ChevronLeft size={22} />
          </button>
          <p className="text-lg font-bold text-textMain tabular-nums">{viewYear}</p>
          <button
            type="button"
            onClick={() => setViewYear((y) => y + 1)}
            className="w-9 h-9 flex items-center justify-center rounded-full text-textMuted active:bg-fill"
            aria-label="Next year"
          >
            <ChevronRight size={22} />
          </button>
        </section>

        <article className="surface-card p-4">
          <p className={SECTION_LABEL}>Year Spent</p>
          <p className="money-display text-2xl font-semibold mt-1 text-textMain">
            {vault.currency}
            {mask(fmt(yearSpent))}
          </p>
          <p className={`money-caption mt-2 tabular-nums ${netSavingsClass(yearNet)}`}>
            {yearNet >= 0 ? 'Left' : 'Short'} {vault.currency}
            {mask(fmt(Math.abs(yearNet)))} for the year
          </p>
        </article>

        {!hasAnyData && (
          <p className="text-sm text-textMuted text-center py-2">
            No entries for {viewYear} yet.
          </p>
        )}

        {categoryYear.grand > 0 && (
          <section className="space-y-3">
            <section>
              <p className={SECTION_LABEL}>Where It Went</p>
              <p className="text-xs text-textMuted mt-0.5">
                Spending by bucket across {viewYear}
              </p>
            </section>
            <section className="space-y-2.5">
              {EXPENSE_CATEGORIES.map((cat) => {
                const spent = categoryYear.totals[cat];
                if (spent <= 0) return null;
                const pct = categoryYear.grand > 0 ? (spent / categoryYear.grand) * 100 : 0;

                return (
                  <article key={cat} className="space-y-1">
                    <section className="flex items-center justify-between gap-2 text-sm">
                      <span className="flex items-center gap-2 font-semibold text-textMain">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: CAT_COLORS[cat] }}
                          aria-hidden
                        />
                        {cat}
                      </span>
                      <span className="money-display font-semibold text-textMain tabular-nums">
                        {vault.currency}
                        {mask(fmt(spent))}
                        <span className="text-xs font-medium text-textMuted ml-1.5">
                          {pct.toFixed(0)}%
                        </span>
                      </span>
                    </section>
                    <span
                      className="block h-2 rounded-full bg-fill overflow-hidden"
                      aria-hidden
                    >
                      <span
                        className="block h-full rounded-full"
                        style={{
                          width: `${Math.max(0, Math.min(100, pct))}%`,
                          backgroundColor: CAT_COLORS[cat],
                        }}
                      />
                    </span>
                  </article>
                );
              })}
            </section>
          </section>
        )}

        {hasAnyData && (
          <section className="space-y-2">
            <section>
              <p className={SECTION_LABEL}>Monthly Spend</p>
              {heaviestMonth && highlights.heaviest.totalSpent > 0 && (
                <p className="text-xs text-textMuted mt-0.5">
                  Peak: {MONTH_NAMES[heaviestMonth.monthIndex]} · {vault.currency}
                  {mask(fmt(heaviestMonth.totalSpent))}
                </p>
              )}
            </section>
            <MonthlySpendChart
              monthSummaries={monthSummaries}
              currency={vault.currency}
              mask={mask}
              viewYear={viewYear}
              selectedMonth={selectedMonth}
              selectedYear={selectedYear}
              onSelectMonth={onSelectMonth}
              onClose={close}
            />
          </section>
        )}

        {highlights.activeCount > 0 && (
          <section className="space-y-2">
            <p className={SECTION_LABEL}>Highlights</p>
            <section className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {highlights.best && (
                <HighlightCard
                  label="Best Savings"
                  variant="positive"
                  monthName={MONTH_NAMES[highlights.best.monthIndex]}
                  value={formatNetLine(vault.currency, mask, highlights.best.netSavings)}
                  valueClassName={netSavingsClass(highlights.best.netSavings)}
                />
              )}
              {highlights.heaviest && highlights.heaviest.totalSpent > 0 && (
                <HighlightCard
                  label="Most Spent"
                  variant="spent"
                  monthName={MONTH_NAMES[highlights.heaviest.monthIndex]}
                  value={`${vault.currency}${mask(fmt(highlights.heaviest.totalSpent))}`}
                  valueClassName="text-textMain"
                />
              )}
            </section>
            <p className="text-xs text-textMuted">
              {highlights.activeCount} of 12 months with data
            </p>
          </section>
        )}
      </section>
    </ModalShell>
  );
}
