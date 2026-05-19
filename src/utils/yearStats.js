import { EXPENSE_CATEGORIES } from '../constants';
import { cleanNum } from '../utils';
import { calcMonthTotals, sumBy, roundMoney } from './financeMath';
import { getPrevMonth, resolveMonthlyConfig } from './monthKeys';

export function filterYearExpenses(expenses, year) {
  return expenses.filter((e) => Number(e.year) === year);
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

/** Spending by budget category for a calendar year (expenses minus refunds). */
export function calcYearCategoryTotals(expenses, year) {
  const yearExpenses = filterYearExpenses(expenses, year);
  const totals = {};

  for (const cat of EXPENSE_CATEGORIES) {
    const spent = sumBy(yearExpenses, (e) => e.category === cat && e.type === 'expense');
    const rev = sumBy(yearExpenses, (e) => e.category === cat && e.type === 'reversal');
    totals[cat] = roundMoney(spent - rev);
  }

  const grand = roundMoney(
    EXPENSE_CATEGORIES.reduce((sum, cat) => sum + totals[cat], 0),
  );

  return { totals, grand };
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

/** Compare selected month to the calendar month before (handles January → prior December). */
export function calcMonthOverMonthCross(expenses, monthlyConfigs, monthIndex, year) {
  const { monthIndex: prevMonth, year: prevYear } = getPrevMonth(monthIndex, year);
  const { config: curConfig } = resolveMonthlyConfig(monthlyConfigs, year, monthIndex);
  const { config: prevConfig } = resolveMonthlyConfig(monthlyConfigs, prevYear, prevMonth);
  const cur = calcMonthTotals(expenses, monthIndex, year, curConfig?.income || '0');
  const prev = calcMonthTotals(expenses, prevMonth, prevYear, prevConfig?.income || '0');
  const delta = cur.netSavings - prev.netSavings;
  const pct =
    prev.netSavings !== 0
      ? ((cur.netSavings - prev.netSavings) / Math.abs(prev.netSavings)) * 100
      : null;
  return { prev, cur, delta, pct, prevMonth, prevYear };
}
