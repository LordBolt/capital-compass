import { calcMonthTotals } from './financeMath';
import { getPrevMonth, resolveMonthlyConfig } from './monthKeys';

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

export function calcMonthOverMonth(monthSummaries, monthIndex) {
  if (monthIndex <= 0) {
    return { prev: null, cur: monthSummaries[monthIndex], delta: null, pct: null };
  }
  const cur = monthSummaries[monthIndex];
  const prev = monthSummaries[monthIndex - 1];
  const delta = cur.netSavings - prev.netSavings;
  const pct =
    prev.netSavings !== 0
      ? ((cur.netSavings - prev.netSavings) / Math.abs(prev.netSavings)) * 100
      : null;
  return { prev, cur, delta, pct };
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
