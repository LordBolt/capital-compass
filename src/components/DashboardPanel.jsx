import { BarChart3, ChevronDown, Settings, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { CAT_COLORS, EXPENSE_CATEGORIES, MONTH_NAMES } from '../constants';
import { fmt } from '../utils';
import { isBudgetLiquidityConstrained, isBucketUsableBelowRemaining } from '../utils/financeMath';
import MoneyHero from './MoneyHero';

function budgetBarFill(cat, isOver) {
  if (isOver) return CAT_COLORS[cat] ?? '#8e8e93';
  return CAT_COLORS[cat] ?? '#8e8e93';
}

const BUDGET_MODE_STORAGE_KEY = 'cc-budget-value-mode';

export default function DashboardPanel({
  finance,
  vault,
  mask,
  isPrivate,
  monthIndex,
  year,
  onOpenConfig,
  onOpenSettle,
  onRollover,
  onDismissRollover,
  rolloverDismissed = false,
  onOpenLedger,
  onOpenYearInsights,
  onCategoryFilter,
}) {
  const [budgetsOpen, setBudgetsOpen] = useState(true);
  const [budgetValueMode, setBudgetValueMode] = useState(() => {
    if (typeof window === 'undefined') return 'left';
    const saved = window.localStorage.getItem(BUDGET_MODE_STORAGE_KEY);
    return saved === 'proportional' ? 'proportional' : 'left';
  });
  const {
    totalInflow,
    totalSpent,
    netSavings,
    ccBalance,
    totalAllocated,
    totalSaved,
    totalBudgetUsable,
    categoryStats,
    hasBudgets,
    prevNetSavings,
    hasRollover,
    sortedExpenses,
  } = finance;

  const monthLabel = `${MONTH_NAMES[monthIndex]} ${year}`;

  const showProportionalOption = useMemo(
    () => isBudgetLiquidityConstrained(categoryStats),
    [categoryStats],
  );

  const displayMode = showProportionalOption ? budgetValueMode : 'left';

  useEffect(() => {
    if (!showProportionalOption && budgetValueMode === 'proportional') {
      setBudgetValueMode('left');
    }
  }, [showProportionalOption, budgetValueMode]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(BUDGET_MODE_STORAGE_KEY, budgetValueMode);
  }, [budgetValueMode]);

  return (
    <section className="space-y-4 w-full">
      <MoneyHero
        currency={vault.currency}
        mask={mask}
        isPrivate={isPrivate}
        netSavings={netSavings}
        totalInflow={totalInflow}
        totalSpent={totalSpent}
        monthLabel={monthLabel}
      />

      <button
        type="button"
        onClick={onOpenYearInsights}
        className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border border-glassBorder bg-cardBg text-sm font-semibold text-textMain active:bg-fill/40"
      >
        <BarChart3 size={18} className="text-accent" />
        Year Insights
      </button>

      {prevNetSavings > 0 && !hasRollover && !rolloverDismissed && (
        <article className="surface-card p-4 w-full relative">
          <button
            type="button"
            onClick={onDismissRollover}
            className="absolute top-3 right-3 p-1.5 rounded-lg text-textMuted hover:text-textMain active:bg-fill"
            aria-label="Dismiss"
          >
            <X size={18} />
          </button>
          <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pr-8">
            <p className="text-sm text-textMain">
              <span className="text-textMuted">From last month · </span>
              {vault.currency}
              {mask(fmt(prevNetSavings))}
            </p>
            <button
              type="button"
              onClick={onRollover}
              className="shrink-0 px-4 py-2 rounded-lg btn-primary text-sm"
            >
              Move Here
            </button>
          </section>
        </article>
      )}

      {ccBalance > 0 && (
        <article className="surface-card p-4 flex items-center justify-between gap-3 w-full">
          <section>
            <p className="text-xs text-textMuted mb-0.5">Card Balance (All Time)</p>
            <p className="money-display text-xl font-semibold text-danger">
              {vault.currency}
              {mask(fmt(ccBalance))}
            </p>
          </section>
          <button
            type="button"
            onClick={onOpenSettle}
            className="px-4 py-2 rounded-lg text-sm font-semibold text-danger border border-danger/30"
            style={{ backgroundColor: 'var(--color-danger-bg)' }}
          >
            Pay Card
          </button>
        </article>
      )}

      <article className="surface-grouped w-full">
        <section className="w-full flex items-center justify-between p-4 gap-2">
          <button
            type="button"
            onClick={() => setBudgetsOpen((o) => !o)}
            className="flex-1 flex items-center justify-between text-left active:bg-fill/30 transition-colors rounded-lg -m-1 p-1"
          >
            <section>
              <h3 className="text-[15px] font-semibold text-textMain">Budgets</h3>
              <p className="text-xs text-textMuted mt-0.5">
                {hasBudgets
                  ? `${vault.currency}${mask(fmt(totalAllocated))} planned · ${vault.currency}${mask(fmt(totalBudgetUsable))} usable now · ${vault.currency}${mask(fmt(totalSaved))} saved`
                  : 'Tap to set up budgets'}
              </p>
            </section>
            <ChevronDown
              size={18}
              className={`text-textMuted transition-transform duration-subtle ease-out shrink-0 ${budgetsOpen ? 'rotate-180' : ''}`}
            />
          </button>
          <button
            type="button"
            onClick={onOpenConfig}
            className="p-2 rounded-lg text-textMuted active:bg-fill shrink-0"
            aria-label="Edit Budgets"
          >
            <Settings size={18} />
          </button>
        </section>

        {budgetsOpen && (
          <section className="px-4 pb-5 space-y-5 border-t border-glassBorder pt-4 animate-fade-in">
            {showProportionalOption && (
              <section className="flex items-center justify-end">
                <section className="segment-track grid grid-cols-2 gap-1 p-1 rounded-xl h-9 w-full sm:w-[20rem]">
                  <button
                    type="button"
                    onClick={() => setBudgetValueMode('proportional')}
                    className={`segment-item h-full rounded-lg text-[11px] font-semibold transition-colors px-2 ${
                      displayMode === 'proportional' ? 'segment-item--active' : ''
                    }`}
                  >
                    Proportional Share
                  </button>
                  <button
                    type="button"
                    onClick={() => setBudgetValueMode('left')}
                    className={`segment-item h-full rounded-lg text-[11px] font-semibold transition-colors px-2 ${
                      displayMode === 'left' ? 'segment-item--active' : ''
                    }`}
                  >
                    Bucket Left
                  </button>
                </section>
              </section>
            )}
            {EXPENSE_CATEGORIES.filter((cat) => categoryStats[cat]).map((cat) => {
              const stats = categoryStats[cat];
              const capped = Math.max(0, Math.min(stats.percent, 100));
              const bucketLeft = Math.max(stats.remaining, 0);
              const showBucketComparison = isBucketUsableBelowRemaining(stats);
              const primaryValue = displayMode === 'proportional' ? stats.usable : bucketLeft;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => onCategoryFilter?.(cat)}
                  className="w-full text-left rounded-xl -mx-1 px-1 py-1 active:bg-fill/30 transition-colors"
                  aria-label={`View ${cat} transactions in ledger`}
                >
                  <section className="flex justify-between items-baseline mb-2">
                    <span className="flex items-center gap-2 text-sm font-semibold text-textMain">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: CAT_COLORS[cat] }}
                        aria-hidden
                      />
                      {cat}
                    </span>
                    <span
                      className={`text-sm font-medium tabular-nums ${
                        stats.isOver ? 'text-danger' : 'text-textMuted'
                      }`}
                    >
                      {vault.currency}
                      {mask(fmt(stats.isOver ? Math.abs(stats.remaining) : primaryValue))}{' '}
                      <span className="text-xs font-normal">
                        {stats.isOver
                          ? 'Over Budget'
                          : displayMode === 'proportional'
                            ? 'Proportional Share'
                            : 'Bucket Left'}
                      </span>
                    </span>
                  </section>
                  {!stats.isOver && showBucketComparison && (
                    <p className="text-[11px] text-textSubtle -mt-1 mb-2 tabular-nums">
                      Proportional: {vault.currency}
                      {mask(fmt(stats.usable))} · Bucket Left: {vault.currency}
                      {mask(fmt(bucketLeft))}
                    </p>
                  )}
                  <span className="h-3 w-full bg-fill rounded-full block overflow-hidden">
                    <span
                      className="h-full block rounded-full transition-[width] duration-500 ease-out"
                      style={{
                        width: `${capped}%`,
                        backgroundColor: budgetBarFill(cat, stats.isOver),
                      }}
                    />
                  </span>
                  <p className="text-xs text-textMuted mt-1.5 tabular-nums">
                    {vault.currency}
                    {mask(fmt(stats.spent))} of {vault.currency}
                    {mask(fmt(stats.limit))}
                    <span className="text-accent ml-1">· View in ledger</span>
                  </p>
                </button>
              );
            })}
            {!hasBudgets && (
              <button
                type="button"
                onClick={onOpenConfig}
                className="w-full py-3 rounded-lg text-sm text-accent font-medium active:bg-fill/40"
              >
                Set Income & Limits
              </button>
            )}
          </section>
        )}
      </article>

      <button
        type="button"
        onClick={onOpenLedger}
        className="w-full py-3 rounded-xl text-sm font-medium text-accent active:opacity-70 md:hidden"
      >
        {sortedExpenses.length > 0
          ? `See all ${sortedExpenses.length} transactions`
          : 'Open Ledger'}
      </button>
    </section>
  );
}
