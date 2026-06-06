import { useMemo } from 'react';
import {
  calcMonthTotals,
  calcCcBalance,
  calcSavingsTotal,
  calcTotalAllocated,
  calcCategoryStats,
  calcSavingsBucketStats,
  hasBudgetLimits,
  filterMonthExpenses,
  groupLedgerByDate,
  hasRolloverInMonth,
} from '../utils/financeMath';
import { formatMonthKey, getPrevMonth, resolveMonthlyConfig } from '../utils/monthKeys';

export function useMonthFinance(vault, selectedMonth, selectedYear) {
  const { expenses, monthlyConfigs } = vault;

  return useMemo(() => {
    const monthKey = formatMonthKey(selectedYear, selectedMonth);
    const { config: monthConfig } = resolveMonthlyConfig(monthlyConfigs, selectedYear, selectedMonth);

    const currentMonthExpenses = filterMonthExpenses(expenses, selectedMonth, selectedYear);
    const baseIncome = monthConfig?.income || '0';
    const { totalInflow, totalSpent, netSavings } = calcMonthTotals(
      expenses,
      selectedMonth,
      selectedYear,
      baseIncome,
    );

    const budgets = monthConfig?.budgets || {};
    const totalAllocated = calcTotalAllocated(budgets);
    const totalSaved = calcSavingsTotal(currentMonthExpenses);

    const { monthIndex: prevMonth, year: prevYear } = getPrevMonth(selectedMonth, selectedYear);
    const { config: prevConfig } = resolveMonthlyConfig(monthlyConfigs, prevYear, prevMonth);
    const { netSavings: prevNetSavings } = calcMonthTotals(
      expenses,
      prevMonth,
      prevYear,
      prevConfig?.income || '0',
    );

    const hasRollover = hasRolloverInMonth(expenses, selectedYear, selectedMonth);
    const ccBalance = calcCcBalance(expenses);
    const { sorted: sortedExpenses, groups: groupedLedger } = groupLedgerByDate(currentMonthExpenses);
    const categoryStats = calcCategoryStats(currentMonthExpenses, budgets, netSavings);
    const totalBudgetUsable = Object.values(categoryStats).reduce(
      (sum, stats) => sum + (stats?.usable || 0),
      0,
    );
    const hasBudgets = hasBudgetLimits(budgets);
    const savingsStats = calcSavingsBucketStats(totalSaved, budgets);

    return {
      monthKey,
      currentMonthExpenses,
      baseIncome,
      totalInflow,
      totalSpent,
      netSavings,
      budgets,
      totalAllocated,
      totalSaved,
      prevMonth,
      prevYear,
      prevNetSavings,
      hasRollover,
      ccBalance,
      sortedExpenses,
      groupedLedger,
      categoryStats,
      totalBudgetUsable,
      hasBudgets,
      savingsStats,
    };
  }, [expenses, monthlyConfigs, selectedMonth, selectedYear]);
}
