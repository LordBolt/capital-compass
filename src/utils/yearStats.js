import { EXPENSE_CATEGORIES, GOAL_CATEGORIES, normalizeEntryCategory } from '../constants';
import { calcMonthTotals, filterMonthExpenses, sumBy, roundMoney } from './financeMath';
import { getExpenseMonthYear, resolveMonthlyConfig } from './monthKeys';

/** Categories shown in year/month spending breakdowns. */
export const YEAR_BREAKDOWN_CATEGORIES = [...EXPENSE_CATEGORIES, ...GOAL_CATEGORIES];

export function filterYearExpenses(expenses, year) {
  return expenses.filter((e) => getExpenseMonthYear(e).year === year);
}

export function calcYearMonthSummaries(expenses, monthlyConfigs, year) {
  const months = [];
  for (let monthIndex = 0; monthIndex < 12; monthIndex += 1) {
    const { config } = resolveMonthlyConfig(monthlyConfigs, year, monthIndex);
    const totals = calcMonthTotals(
      expenses,
      monthIndex,
      year,
      config?.income || '0',
    );
    months.push({
      monthIndex,
      year,
      hasData:
        totals.totalInflow > 0 ||
        totals.totalSpent > 0 ||
        cleanConfigIncome(config),
      ...totals,
    });
  }
  return months;
}

function cleanConfigIncome(config) {
  const n = Number(String(config?.income ?? '').replace(/,/g, ''));
  return Number.isFinite(n) && n > 0;
}

function categoryTotalsFromExpenses(expenseList, categories = YEAR_BREAKDOWN_CATEGORIES) {
  const totals = {};

  for (const cat of categories) {
    const spent = sumBy(
      expenseList,
      (e) => normalizeEntryCategory(e.category) === cat && e.type === 'expense',
    );
    const rev = sumBy(
      expenseList,
      (e) => normalizeEntryCategory(e.category) === cat && e.type === 'reversal',
    );
    totals[cat] = roundMoney(spent - rev);
  }

  const grand = roundMoney(
    categories.reduce((sum, cat) => sum + totals[cat], 0),
  );

  return { totals, grand };
}

/** Spending and goal transfers by bucket for a calendar year (new bucket names only). */
export function calcYearCategoryTotals(expenses, year) {
  return categoryTotalsFromExpenses(filterYearExpenses(expenses, year));
}

/** Spending and goal transfers by bucket for one month (new bucket names only). */
export function calcMonthCategoryTotals(expenses, monthIndex, year) {
  return categoryTotalsFromExpenses(filterMonthExpenses(expenses, monthIndex, year));
}

/** Best savings month, heaviest spend month, and how many months have data. */
export function calcYearHighlights(monthSummaries) {
  const withData = monthSummaries.filter((m) => m.hasData);

  if (withData.length === 0) {
    return { activeCount: 0, best: null, heaviest: null };
  }

  let best = withData[0];
  let heaviest = withData[0];

  for (const m of withData) {
    if (m.netSavings > best.netSavings) best = m;
    if (m.totalSpent > heaviest.totalSpent) heaviest = m;
  }

  return {
    activeCount: withData.length,
    best: { monthIndex: best.monthIndex, netSavings: best.netSavings },
    heaviest: { monthIndex: heaviest.monthIndex, totalSpent: heaviest.totalSpent },
  };
}
