import { useMemo } from 'react';
import {
  calcMonthTotals,
  calcCcBalance,
  calcGoalCategoryTotal,
  calcTotalGoalTransfers,
  calcTotalAllocated,
  calcCategoryStats,
  calcGoalBucketStats,
  hasBudgetLimits,
  filterMonthExpenses,
  groupLedgerByDate,
  hasRolloverInMonth,
} from '../utils/financeMath';
import { SHIELD_CATEGORY, WEALTH_CATEGORY } from '../constants';
import { budgetsForDisplay } from '../utils/budgetConfig';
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

    const budgets = budgetsForDisplay(monthConfig?.budgets);
    const totalAllocated = calcTotalAllocated(budgets);
    const totalShield = calcGoalCategoryTotal(currentMonthExpenses, SHIELD_CATEGORY);
    const totalWealth = calcGoalCategoryTotal(currentMonthExpenses, WEALTH_CATEGORY);
    const totalSaved = calcTotalGoalTransfers(currentMonthExpenses);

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
    const shieldStats = calcGoalBucketStats(totalShield, budgets, SHIELD_CATEGORY);
    const wealthStats = calcGoalBucketStats(totalWealth, budgets, WEALTH_CATEGORY);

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
      totalShield,
      totalWealth,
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
      shieldStats,
      wealthStats,
    };
  }, [expenses, monthlyConfigs, selectedMonth, selectedYear]);
}
