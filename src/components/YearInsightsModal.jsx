import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { CAT_COLORS, EXPENSE_CATEGORIES, MONTH_NAMES } from '../constants';
import { fmt } from '../utils';
import {
  calcYearCategoryTotals,
  calcYearFundingCoverage,
  calcYearHighlights,
  calcYearMonthSummaries,
} from '../utils/yearStats';
import { useRegisterBackClose } from '../context/BackStackContext';
import ModalShell from './ui/ModalShell';

const SECTION_LABEL = 'text-[11px] font-bold text-textMuted uppercase tracking-wide';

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

function HighlightCard({ label, monthName, value, valueClassName }) {
  return (
    <article className="surface-card p-3.5 min-h-[5.25rem] flex flex-col">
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
  const fundingCoverage = useMemo(
    () => calcYearFundingCoverage(vault.expenses, vault.monthlyConfigs, viewYear),
    [vault.expenses, vault.monthlyConfigs, viewYear],
  );

  if (!isOpen) return null;

  const yearNet = monthSummaries.reduce((s, m) => s + m.netSavings, 0);
  const yearSpent = monthSummaries.reduce((s, m) => s + m.totalSpent, 0);
  const hasAnyData = highlights.activeCount > 0;

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Year Insights"
      subtitle="Tap a month to open it"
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

        <section className="grid grid-cols-2 gap-3">
          <article className="surface-card p-4">
            <p className={SECTION_LABEL}>Year Net</p>
            <p className={`money-display text-xl font-semibold mt-1 ${netSavingsClass(yearNet)}`}>
              {vault.currency}
              {mask(fmt(yearNet))}
            </p>
          </article>
          <article className="surface-card p-4">
            <p className={SECTION_LABEL}>Year Spent</p>
            <p className="money-display text-xl font-semibold mt-1 text-textMain">
              {vault.currency}
              {mask(fmt(yearSpent))}
            </p>
          </article>
        </section>
        {fundingCoverage.plannedTotal > 0 && (
          <article className="surface-card p-4">
            <p className={SECTION_LABEL}>Cash-Backed Budgets</p>
            <p className="money-display text-sm font-semibold mt-1 text-textMain">
              {vault.currency}
              {mask(fmt(fundingCoverage.fundableTotal))} of {vault.currency}
              {mask(fmt(fundingCoverage.plannedTotal))}
            </p>
            <p className="text-xs text-textMuted mt-1">
              {fundingCoverage.coveragePct}% of yearly planned budgets were cash-backed.
            </p>
          </article>
        )}

        {!hasAnyData && (
          <p className="text-sm text-textMuted text-center py-2">
            No entries for {viewYear} yet.
          </p>
        )}

        {highlights.activeCount > 0 && (
          <section className="space-y-2">
            <p className={SECTION_LABEL}>Highlights</p>
            <section className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {highlights.best && (
                <HighlightCard
                  label="Best Savings"
                  monthName={MONTH_NAMES[highlights.best.monthIndex]}
                  value={formatNetLine(vault.currency, mask, highlights.best.netSavings)}
                  valueClassName={netSavingsClass(highlights.best.netSavings)}
                />
              )}
              {highlights.heaviest && highlights.heaviest.totalSpent > 0 && (
                <HighlightCard
                  label="Most Spent"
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

        {categoryYear.grand > 0 && (
          <section className="space-y-3">
            <p className={SECTION_LABEL}>Where It Went</p>
            <section className="space-y-2.5">
              {EXPENSE_CATEGORIES.map((cat) => {
                const spent = categoryYear.totals[cat];
                if (spent <= 0) return null;
                const pct = categoryYear.grand > 0 ? (spent / categoryYear.grand) * 100 : 0;

                return (
                  <article key={cat} className="space-y-1">
                    <section className="flex items-center justify-between gap-2 text-sm">
                      <span className="font-semibold text-textMain">{cat}</span>
                      <span className="money-display font-semibold text-textMain tabular-nums">
                        {vault.currency}
                        {mask(fmt(spent))}
                        <span className="text-xs font-medium text-textMuted ml-1.5">
                          {pct.toFixed(0)}%
                        </span>
                      </span>
                    </section>
                    <span
                      className="block h-1.5 rounded-full bg-fill overflow-hidden"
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

        <section className="space-y-2">
          <p className={SECTION_LABEL}>Months</p>
          <section className="grid grid-cols-3 gap-2">
            {monthSummaries.map((m) => {
              const isSelected =
                viewYear === selectedYear && m.monthIndex === selectedMonth;

              return (
                <button
                  key={m.monthIndex}
                  type="button"
                  onClick={() => {
                    onSelectMonth(m.monthIndex, viewYear);
                    onClose();
                  }}
                  className={`surface-card px-3 py-2.5 text-left transition-all active:scale-[0.98] ${
                    isSelected ? 'ring-2 ring-accent' : ''
                  } ${!m.hasData ? 'opacity-50' : ''}`}
                >
                  <p className="text-[11px] font-bold text-textMuted">
                    {MONTH_NAMES[m.monthIndex].slice(0, 3)}
                  </p>
                  <p
                    className={`money-display text-xs font-semibold mt-1 truncate ${netSavingsClass(m.netSavings)}`}
                  >
                    {m.hasData ? formatNetLine(vault.currency, mask, m.netSavings) : '—'}
                  </p>
                </button>
              );
            })}
          </section>
        </section>
      </section>
    </ModalShell>
  );
}
