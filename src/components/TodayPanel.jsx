import { BarChart3, ChevronDown, Settings, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  categoryColor,
  EXPENSE_CATEGORIES,
  GOAL_CATEGORIES,
  INCOME_COLORS,
  MONTH_NAMES,
  SHIELD_BUCKET_HINT,
  SHIELD_CATEGORY,
  WEALTH_BUCKET_HINT,
} from '../constants';
import { fmt } from '../utils';
import {
  calcDaySpent,
  filterTodayExpenses,
  isBudgetLiquidityConstrained,
  isBucketUsableBelowRemaining,
} from '../utils/financeMath';
import { loadEntryTemplates } from '../utils/entryTemplates';
import MoneyHero from './MoneyHero';
import GoalBucketRow from './GoalBucketRow';
import BudgetBucketRow from './BudgetBucketRow';

const BUDGET_MODE_STORAGE_KEY = 'cc-budget-value-mode';

function EntryRow({ item, currency, mask, onEdit }) {
  const isPayment = item.type === 'payment';
  const isIncome = item.type === 'income';
  const dotColor = isPayment
    ? 'var(--color-success)'
    : isIncome
      ? INCOME_COLORS[item.category] || 'var(--color-success)'
      : categoryColor(item.category);

  const time = new Date(item.timestamp).toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
  });

  return (
    <button
      type="button"
      onClick={() => onEdit(item)}
      className="w-full text-left px-4 py-3.5 flex items-center gap-3 active:bg-fill/40 transition-colors border-b border-glassBorder last:border-b-0"
    >
      <span
        className="w-2 h-2 rounded-full shrink-0 mt-0.5"
        style={{ backgroundColor: dotColor }}
        aria-hidden
      />
      <section className="min-w-0 flex-1">
        <p className="money-row truncate">{item.desc}</p>
        <p className="money-caption text-textMuted mt-0.5">
          {time}
          {item.method ? ` · ${item.method}` : ''}
        </p>
      </section>
      <p
        className={`money-row shrink-0 tabular-nums ${
          isIncome ? 'text-success' : isPayment ? 'text-textMuted' : 'text-textMain'
        }`}
      >
        {isIncome ? '+' : ''}
        {currency}
        {mask(fmt(item.amount))}
      </p>
    </button>
  );
}

export default function TodayPanel({
  finance,
  vault,
  mask,
  isPrivate,
  monthIndex,
  year,
  isCurrentMonth = true,
  rolloverDismissed = false,
  onCategoryFilter,
  onEditEntry,
  onQuickAdd,
  onOpenConfig,
  onOpenSettle,
  onRollover,
  onDismissRollover,
  onOpenYearInsights,
}) {
  const [templates, setTemplates] = useState([]);
  const [budgetsOpen, setBudgetsOpen] = useState(true);
  const [budgetValueMode, setBudgetValueMode] = useState(() => {
    if (typeof window === 'undefined') return 'left';
    const saved = window.localStorage.getItem(BUDGET_MODE_STORAGE_KEY);
    return saved === 'proportional' ? 'proportional' : 'left';
  });

  const now = useMemo(() => new Date(), []);
  const todayLabel = now.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
  });
  const monthLabel = `${MONTH_NAMES[monthIndex]} ${year}`;

  const {
    categoryStats,
    hasBudgets,
    shieldStats,
    wealthStats,
    totalShield,
    totalWealth,
    totalSaved,
    totalAllocated,
    totalBudgetUsable,
    currentMonthExpenses,
    netSavings,
    totalInflow,
    totalSpent,
    ccBalance,
    prevNetSavings,
    hasRollover,
  } = finance;

  const showProportionalOption = useMemo(
    () => isBudgetLiquidityConstrained(categoryStats),
    [categoryStats],
  );
  const displayMode = showProportionalOption ? budgetValueMode : 'left';

  const todayEntries = useMemo(
    () =>
      filterTodayExpenses(currentMonthExpenses, now).sort(
        (a, b) => Number(b.timestamp) - Number(a.timestamp),
      ),
    [currentMonthExpenses, now],
  );

  const daySpent = useMemo(() => calcDaySpent(currentMonthExpenses, now), [currentMonthExpenses, now]);

  useEffect(() => {
    setTemplates(loadEntryTemplates());
  }, []);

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
        <section className="px-4 pt-4 pb-3">
          <section className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setBudgetsOpen((o) => !o)}
              className="flex-1 flex items-center justify-between gap-3 min-w-0 text-left rounded-lg -m-1 p-1 active:bg-fill/30 transition-colors"
            >
              <h3 className="text-[15px] font-semibold text-textMain">Buckets</h3>
              <ChevronDown
                size={18}
                className={`text-textMuted transition-transform duration-subtle ease-out shrink-0 ${budgetsOpen ? 'rotate-180' : ''}`}
              />
            </button>
            <button
              type="button"
              onClick={onOpenConfig}
              className="p-2 rounded-lg text-textMuted active:bg-fill shrink-0"
              aria-label="Month setup"
            >
              <Settings size={18} />
            </button>
          </section>

          {hasBudgets ? (
            <section className="grid grid-cols-3 gap-2 mt-3">
              {[
                { label: 'Allocated', value: totalAllocated },
                { label: 'Available', value: totalBudgetUsable },
                { label: 'Saved', value: totalSaved },
              ].map(({ label, value }) => (
                <section
                  key={label}
                  className="rounded-xl border border-glassBorder bg-fill/25 px-2.5 py-2 min-w-0 text-center"
                >
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-textSubtle">
                    {label}
                  </p>
                  <p className="text-sm font-semibold text-textMain tabular-nums truncate mt-1">
                    {vault.currency}
                    {mask(fmt(value))}
                  </p>
                </section>
              ))}
            </section>
          ) : (
            <p className="text-xs text-textMuted mt-2">
              Open month setup to set income and limits
            </p>
          )}
        </section>

        {budgetsOpen && (
          <section className="border-t border-glassBorder">
            {showProportionalOption && (
              <section className="px-4 pt-3 pb-1">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-textSubtle mb-2">
                  Show amounts as
                </p>
                <section className="segment-track grid grid-cols-2 gap-1 p-1 rounded-xl h-9">
                  <button
                    type="button"
                    onClick={() => setBudgetValueMode('proportional')}
                    className={`segment-item h-full rounded-lg text-[11px] font-semibold transition-colors px-2 ${
                      displayMode === 'proportional' ? 'segment-item--active' : ''
                    }`}
                  >
                    Fair share
                  </button>
                  <button
                    type="button"
                    onClick={() => setBudgetValueMode('left')}
                    className={`segment-item h-full rounded-lg text-[11px] font-semibold transition-colors px-2 ${
                      displayMode === 'left' ? 'segment-item--active' : ''
                    }`}
                  >
                    Bucket limit
                  </button>
                </section>
              </section>
            )}

            <section className="divide-y divide-glassBorder">
              {EXPENSE_CATEGORIES.filter((cat) => categoryStats[cat]).map((cat) => {
                const stats = categoryStats[cat];
                const bucketLeft = Math.max(stats.remaining, 0);
                const showBucketComparison = isBucketUsableBelowRemaining(stats);
                const primaryValue = displayMode === 'proportional' ? stats.usable : bucketLeft;
                const statusLabel = stats.isOver
                  ? 'Over limit'
                  : displayMode === 'proportional'
                    ? 'Share left'
                    : 'Left in bucket';
                const footnote =
                  !stats.isOver && showBucketComparison
                    ? `Fair share ${vault.currency}${mask(fmt(stats.usable))} · Bucket ${vault.currency}${mask(fmt(bucketLeft))}`
                    : null;

                return (
                  <BudgetBucketRow
                    key={cat}
                    name={cat}
                    color={categoryColor(cat)}
                    statusLabel={statusLabel}
                    headline={`${vault.currency}${mask(fmt(stats.isOver ? Math.abs(stats.remaining) : primaryValue))}`}
                    headlineTone={stats.isOver ? 'danger' : 'default'}
                    metaLine={`${vault.currency}${mask(fmt(stats.spent))} spent · ${vault.currency}${mask(fmt(stats.limit))} limit`}
                    footnote={footnote}
                    percent={stats.percent}
                    onClick={() => onCategoryFilter?.(cat)}
                  />
                );
              })}

              {!hasBudgets && (
                <section className="px-4 py-4">
                  <button
                    type="button"
                    onClick={onOpenConfig}
                    className="w-full py-3 rounded-xl text-sm text-accent font-semibold active:bg-fill/40 border border-dashed border-glassBorder"
                  >
                    Set up month
                  </button>
                </section>
              )}

              {GOAL_CATEGORIES.map((cat) => {
                const stats = cat === SHIELD_CATEGORY ? shieldStats : wealthStats;
                const logged = cat === SHIELD_CATEGORY ? totalShield : totalWealth;
                const hint = cat === SHIELD_CATEGORY ? SHIELD_BUCKET_HINT : WEALTH_BUCKET_HINT;
                if (!stats && logged <= 0) return null;

                return (
                  <GoalBucketRow
                    key={cat}
                    category={cat}
                    bucketHint={hint}
                    goalStats={stats}
                    totalLogged={logged}
                    currency={vault.currency}
                    mask={mask}
                    onTap={() => onCategoryFilter?.(cat)}
                    compact
                  />
                );
              })}
            </section>
          </section>
        )}
      </article>

      {templates.length > 0 && (
        <section>
          <p className="money-caption text-textMuted mb-2 px-1">Quick Add</p>
          <section className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
            {templates.slice(0, 6).map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => onQuickAdd?.(tpl)}
                className="shrink-0 px-4 py-2.5 rounded-full bg-fill text-textMain money-caption font-semibold active:opacity-70 max-w-[9rem] truncate"
              >
                {tpl.label || tpl.desc}
              </button>
            ))}
          </section>
        </section>
      )}

      {isCurrentMonth && (
      <section>
        <header className="flex items-baseline justify-between px-1 mb-2">
          <h2 className="money-row font-semibold text-textMain">{todayLabel}</h2>
          <p className="money-caption text-textMuted tabular-nums">
            {vault.currency}
            {mask(fmt(daySpent))} spent
          </p>
        </header>

        {todayEntries.length === 0 ? (
          <article className="surface-card px-4 py-10 text-center">
            <p className="money-row text-textMuted">Nothing logged yet</p>
            <p className="money-caption text-textSubtle mt-2">
              Tap + to log an expense or transfer
            </p>
          </article>
        ) : (
          <article className="surface-grouped">
            {todayEntries.map((item) => (
              <EntryRow
                key={item.id}
                item={item}
                currency={vault.currency}
                mask={mask}
                onEdit={onEditEntry}
              />
            ))}
          </article>
        )}
      </section>
      )}
    </section>
  );
}
