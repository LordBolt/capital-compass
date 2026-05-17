import { cleanNum } from '../utils.js';

export function calcMonthTotals(expenses, monthIndex, year, baseIncome = '0') {
  const monthExpenses = expenses.filter((e) => e.month === monthIndex && e.year === year);

  const adHocIncome = monthExpenses
    .filter((e) => e.type === 'income')
    .reduce((s, e) => s + cleanNum(e.amount), 0);
  const totalInflow = cleanNum(baseIncome) + adHocIncome;

  const spentExp = monthExpenses
    .filter((e) => e.type === 'expense')
    .reduce((s, e) => s + cleanNum(e.amount), 0);
  const spentRev = monthExpenses
    .filter((e) => e.type === 'reversal')
    .reduce((s, e) => s + cleanNum(e.amount), 0);
  const totalSpent = spentExp - spentRev;

  return {
    totalInflow,
    totalSpent,
    netSavings: totalInflow - totalSpent,
  };
}

export function calcCcBalance(expenses) {
  const ccExp = expenses
    .filter((e) => e.method === 'Credit Card' && e.type === 'expense')
    .reduce((s, e) => s + cleanNum(e.amount), 0);
  const ccRev = expenses
    .filter((e) => e.method === 'Credit Card' && e.type === 'reversal')
    .reduce((s, e) => s + cleanNum(e.amount), 0);
  const ccInc = expenses
    .filter((e) => e.method === 'Credit Card' && e.type === 'income')
    .reduce((s, e) => s + cleanNum(e.amount), 0);
  const paid = expenses
    .filter((e) => e.type === 'payment')
    .reduce((s, e) => s + cleanNum(e.amount), 0);
  return Number((ccExp - ccRev - paid - ccInc).toFixed(2));
}
