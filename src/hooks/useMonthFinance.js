import { useMemo } from 'react';
import { EXPENSE_CATEGORIES } from '../constants';
import { cleanNum } from '../utils';
import {
  formatMonthKey,
  getPrevMonth,
  resolveMonthlyConfig,
  isRolloverTransaction,
} from '../utils/monthKeys';

function sumBy(items, predicate) {
  return items.filter(predicate).reduce((sum, e) => sum + cleanNum(e.amount), 0);
}

function groupLedgerByDate(expenses) {
  const sorted = [...expenses].sort(
    (a, b) => b.timestamp - a.timestamp || String(b.id).localeCompare(String(a.id)),
  );
  const groups = [];
  let lastDate = null;
  sorted.forEach((exp) => {
    if (exp.displayDate !== lastDate) {
      groups.push({ title: exp.displayDate, data: [exp] });
      lastDate = exp.displayDate;
    } else {
      groups[groups.length - 1].data.push(exp);
    }
  });
  return { sorted, groups };
}

export function useMonthFinance(vault, selectedMonth, selectedYear) {
  return useMemo(() => {
    const { expenses, monthlyConfigs } = vault;
    const monthKey = formatMonthKey(selectedYear, selectedMonth);
    const { config: monthConfig } = resolveMonthlyConfig(monthlyConfigs, selectedYear, selectedMonth);

    const currentMonthExpenses = expenses.filter(
      (e) => e.month === selectedMonth && e.year === selectedYear,
    );

    const baseIncome = monthConfig?.income || '0';
    const adHocIncome = sumBy(currentMonthExpenses, (e) => e.type === 'income');
    const totalInflow = cleanNum(baseIncome) + adHocIncome;

    const totalSpentExpenses = sumBy(currentMonthExpenses, (e) => e.type === 'expense');
    const totalSpentReversals = sumBy(currentMonthExpenses, (e) => e.type === 'reversal');
    const totalSpent = totalSpentExpenses - totalSpentReversals;
    const netSavings = totalInflow - totalSpent;

    const budgets = monthConfig?.budgets || {};
    const totalAllocated = Object.values(budgets).reduce((sum, val) => sum + cleanNum(val), 0);

    const savedExp = sumBy(
      currentMonthExpenses,
      (e) => e.category === 'Savings' && e.type === 'expense',
    );
    const savedRev = sumBy(
      currentMonthExpenses,
      (e) => e.category === 'Savings' && e.type === 'reversal',
    );
    const totalSaved = savedExp - savedRev;

    const { monthIndex: prevMonth, year: prevYear } = getPrevMonth(selectedMonth, selectedYear);
    const prevExpenses = expenses.filter((e) => e.month === prevMonth && e.year === prevYear);
    const { config: prevConfig } = resolveMonthlyConfig(monthlyConfigs, prevYear, prevMonth);

    const prevAdHocIncome = sumBy(prevExpenses, (e) => e.type === 'income');
    const prevTotalInflow = cleanNum(prevConfig?.income || '0') + prevAdHocIncome;
    const prevTotalSpentExp = sumBy(prevExpenses, (e) => e.type === 'expense');
    const prevTotalSpentRev = sumBy(prevExpenses, (e) => e.type === 'reversal');
    const prevTotalSpent = prevTotalSpentExp - prevTotalSpentRev;
    const prevNetSavings = prevTotalInflow - prevTotalSpent;

    const hasRollover = currentMonthExpenses.some((e) =>
      isRolloverTransaction(e, selectedYear, selectedMonth),
    );

    const ccExpenses = sumBy(expenses, (e) => e.method === 'Credit Card' && e.type === 'expense');
    const ccReversals = sumBy(expenses, (e) => e.method === 'Credit Card' && e.type === 'reversal');
    const ccIncome = sumBy(expenses, (e) => e.method === 'Credit Card' && e.type === 'income');
    const totalCcPaid = sumBy(expenses, (e) => e.type === 'payment');
    const totalCcSpent = ccExpenses - ccReversals;
    const ccBalance = Number((totalCcSpent - totalCcPaid - ccIncome).toFixed(2));

    const { sorted: sortedExpenses, groups: groupedLedger } = groupLedgerByDate(currentMonthExpenses);

    const categoryStats = {};
    for (const cat of EXPENSE_CATEGORIES) {
      const limit = cleanNum(budgets[cat]) || 0;
      if (limit === 0) continue;
      const catSpent = sumBy(
        currentMonthExpenses,
        (e) => e.category === cat && e.type === 'expense',
      );
      const catRev = sumBy(
        currentMonthExpenses,
        (e) => e.category === cat && e.type === 'reversal',
      );
      const spent = catSpent - catRev;
      const remaining = limit - spent;
      const percent = limit > 0 ? (spent / limit) * 100 : 0;
      categoryStats[cat] = { limit, spent, remaining, percent, isOver: remaining < 0 };
    }

    const hasBudgets = Object.keys(budgets)
      .filter((k) => k !== 'Savings')
      .some((cat) => cleanNum(budgets[cat]) > 0);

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
      hasBudgets,
    };
  }, [vault.expenses, vault.monthlyConfigs, selectedMonth, selectedYear]);
}
