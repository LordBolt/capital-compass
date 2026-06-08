import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { categoryColor, MONTH_NAMES } from '../constants';
import { YEAR_BREAKDOWN_CATEGORIES } from '../utils/yearStats';
import { fmt } from '../utils';
import {
  calcMonthCategoryTotals,
  calcYearCategoryTotals,
  calcYearHighlights,
  calcYearMonthSummaries,
} from '../utils/yearStats';
import { useRegisterBackClose } from '../context/BackStackContext';
import ModalShell from './ui/ModalShell';

const SECTION_LABEL = 'text-[11px] font-bold text-textMuted uppercase tracking-wide';

function monthNumber(monthIndex) {
  return String(monthIndex + 1).padStart(2, '0');
}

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
      <p className={SECTION_LABEL}>{label}</p>
      <section className="mt-auto pt-3 flex items-end justify-between gap-3 w-full">
        <p className="text-sm font-semibold text-textMain">{monthName}</p>
        <p className={`money-display text-base font-semibold tabular-nums text-right shrink-0 ${valueClassName}`}>
          {value}
        </p>
      </section>
    </article>
  );
}

function CategoryBreakdown({ totals, grand, currency, mask, nested = false }) {
  if (grand <= 0) return null;

  return (
    <section
      className={`space-y-2.5 ${nested ? 'mt-3 pt-3 border-t border-glassBorder' : ''}`}
    >
      {YEAR_BREAKDOWN_CATEGORIES.map((cat) => {
        const spent = totals[cat];
        if (spent <= 0) return null;
        const pct = grand > 0 ? (spent / grand) * 100 : 0;

        return (
          <article key={cat} className="space-y-1">
            <section className="flex items-center justify-between gap-2 text-sm">
              <span className="flex items-center gap-2 font-semibold text-textMain">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: categoryColor(cat) }}
                  aria-hidden
                />
                {cat}
              </span>
              <span className="money-display font-semibold text-textMain tabular-nums">
                {currency}
                {mask(fmt(spent))}
                <span className="text-xs font-medium text-textMuted ml-1.5">
                  {pct.toFixed(0)}%
                </span>
              </span>
            </section>
            <span className="block h-2 rounded-full bg-fill overflow-hidden" aria-hidden>
              <span
                className="block h-full rounded-full"
                style={{
                  width: `${Math.max(0, Math.min(100, pct))}%`,
                  backgroundColor: categoryColor(cat),
                }}
              />
            </span>
          </article>
        );
      })}
    </section>
  );
}

function MonthlySpendChart({
  monthSummaries,
  currency,
  mask,
  peakMonthIndex,
  focusedMonthIndex,
  onFocusMonth,
}) {
  const maxSpent = Math.max(...monthSummaries.map((m) => m.totalSpent), 1);

  return (
    <article className="surface-card p-4">
      <section className="flex gap-1 h-[7.5rem]" aria-label="Monthly spending chart">
        {monthSummaries.map((m) => {
          const heightPct =
            m.totalSpent > 0 ? Math.max(10, (m.totalSpent / maxSpent) * 100) : 0;
          const monthLabel = MONTH_NAMES[m.monthIndex];
          const monthNum = monthNumber(m.monthIndex);
          const hasSpent = m.totalSpent > 0;
          const hasFocus = focusedMonthIndex !== null;
          const isFocused = m.monthIndex === focusedMonthIndex;
          const isPeak =
            !hasFocus && hasSpent && m.monthIndex === peakMonthIndex;

          return (
            <button
              key={m.monthIndex}
              type="button"
              onClick={() => onFocusMonth(m.monthIndex)}
              className="group flex-1 flex flex-col items-center min-w-0 h-full gap-1.5"
              aria-label={`${monthLabel}: ${currency}${mask(fmt(m.totalSpent))} spent`}
              aria-pressed={isFocused}
            >
              <span className="flex-1 w-full flex items-end justify-center min-h-0">
                <span
                  className={`chart-bar ${
                    isFocused || isPeak
                      ? 'chart-bar--selected'
                      : hasSpent
                        ? 'chart-bar--filled'
                        : 'chart-bar--empty'
                  }`}
                  style={{ height: hasSpent ? `${heightPct}%` : '3px' }}
                />
              </span>
              <span
                className={`text-[10px] font-bold tabular-nums leading-none ${
                  isFocused || isPeak ? 'text-accent' : 'text-textMuted'
                }`}
              >
                {monthNum}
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
  mask,
}) {
  const [viewYear, setViewYear] = useState(selectedYear);
  const [focusedMonthIndex, setFocusedMonthIndex] = useState(null);

  useRegisterBackClose(isOpen, onClose);

  useEffect(() => {
    if (isOpen) {
      setViewYear(selectedYear);
      setFocusedMonthIndex(selectedMonth);
    }
  }, [isOpen, selectedYear, selectedMonth]);

  useEffect(() => {
    setFocusedMonthIndex(null);
  }, [viewYear]);

  const monthSummaries = useMemo(
    () => calcYearMonthSummaries(vault.expenses, vault.monthlyConfigs, viewYear),
    [vault.expenses, vault.monthlyConfigs, viewYear],
  );

  const categoryYear = useMemo(
    () => calcYearCategoryTotals(vault.expenses, viewYear),
    [vault.expenses, viewYear],
  );

  const highlights = useMemo(() => calcYearHighlights(monthSummaries), [monthSummaries]);

  const focusedMonthCategories = useMemo(() => {
    if (focusedMonthIndex === null) return null;
    return calcMonthCategoryTotals(vault.expenses, focusedMonthIndex, viewYear);
  }, [vault.expenses, focusedMonthIndex, viewYear]);

  if (!isOpen) return null;

  const yearNet = monthSummaries.reduce((s, m) => s + m.netSavings, 0);
  const yearSpent = monthSummaries.reduce((s, m) => s + m.totalSpent, 0);
  const hasAnyData = highlights.activeCount > 0;
  const peakMonthIndex =
    highlights.heaviest && highlights.heaviest.totalSpent > 0
      ? highlights.heaviest.monthIndex
      : null;
  const focusedMonth =
    focusedMonthIndex !== null ? monthSummaries[focusedMonthIndex] : null;

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Year Insights"
      subtitle="Tap a month for details"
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
            <article className="surface-card p-4">
              <CategoryBreakdown
                totals={categoryYear.totals}
                grand={categoryYear.grand}
                currency={vault.currency}
                mask={mask}
              />
            </article>
          </section>
        )}

        {hasAnyData && (
          <section className="space-y-2">
            <p className={SECTION_LABEL}>Monthly Spend</p>
            <MonthlySpendChart
              monthSummaries={monthSummaries}
              currency={vault.currency}
              mask={mask}
              peakMonthIndex={peakMonthIndex}
              focusedMonthIndex={focusedMonthIndex}
              onFocusMonth={setFocusedMonthIndex}
            />
            {focusedMonth && (
              <article className="surface-card p-3.5">
                <p className="text-sm font-semibold text-textMain">
                  {MONTH_NAMES[focusedMonth.monthIndex]} {viewYear}
                </p>
                <section className="mt-2 grid grid-cols-2 gap-3 text-sm">
                  <section>
                    <p className="money-caption text-textMuted">Spent</p>
                    <p className="money-row text-textMain mt-0.5">
                      {vault.currency}
                      {mask(fmt(focusedMonth.totalSpent))}
                    </p>
                  </section>
                  <section>
                    <p className="money-caption text-textMuted">Left</p>
                    <p className={`money-row mt-0.5 ${netSavingsClass(focusedMonth.netSavings)}`}>
                      {formatNetLine(vault.currency, mask, focusedMonth.netSavings)}
                    </p>
                  </section>
                </section>
                {focusedMonthCategories && (
                  <CategoryBreakdown
                    nested
                    totals={focusedMonthCategories.totals}
                    grand={focusedMonthCategories.grand}
                    currency={vault.currency}
                    mask={mask}
                  />
                )}
              </article>
            )}
          </section>
        )}

        {hasAnyData && (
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
