import { EXPENSE_CATEGORIES } from '../constants';
import { cleanNum } from '../utils';
import { calcMonthTotals, calcTotalAllocated, sumBy, roundMoney } from './financeMath';
import { resolveMonthlyConfig } from './monthKeys';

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

/** Planned yearly budgets vs cash-backed capacity from monthly net savings. */
export function calcYearFundingCoverage(expenses, monthlyConfigs, year) {
  let planned = 0;
  let fundable = 0;

  for (let monthIndex = 0; monthIndex < 12; monthIndex += 1) {
    const { config } = resolveMonthlyConfig(monthlyConfigs, year, monthIndex);
    const totals = calcMonthTotals(expenses, monthIndex, year, config?.income || '0');
    const monthPlanned = calcTotalAllocated(config?.budgets || {});
    planned += monthPlanned;
    fundable += Math.min(monthPlanned, Math.max(0, totals.netSavings));
  }

  const plannedTotal = roundMoney(planned);
  const fundableTotal = roundMoney(fundable);
  const coveragePct = plannedTotal > 0 ? roundMoney((fundableTotal / plannedTotal) * 100) : null;

  return { plannedTotal, fundableTotal, coveragePct };
}
