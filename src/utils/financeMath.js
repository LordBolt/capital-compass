import { EXPENSE_CATEGORIES } from '../constants.js';
import { cleanNum } from '../utils.js';
import { isRolloverTransaction, matchesMonthYear } from './monthKeys.js';

/** Round money to 2 decimals (avoids float drift in totals). */
export function roundMoney(n) {
  return Number((Number(n) || 0).toFixed(2));
}

export function sumBy(items, predicate) {
  return items.filter(predicate).reduce((sum, e) => sum + cleanNum(e.amount), 0);
}

export function filterMonthExpenses(expenses, monthIndex, year) {
  return expenses.filter((e) => matchesMonthYear(e, monthIndex, year));
}

export function calcMonthTotals(expenses, monthIndex, year, baseIncome = '0') {
  const monthExpenses = filterMonthExpenses(expenses, monthIndex, year);

  const adHocIncome = sumBy(monthExpenses, (e) => e.type === 'income');
  const totalInflow = roundMoney(cleanNum(baseIncome) + adHocIncome);

  const spentExp = sumBy(monthExpenses, (e) => e.type === 'expense');
  const spentRev = sumBy(monthExpenses, (e) => e.type === 'reversal');
  const totalSpent = roundMoney(spentExp - spentRev);

  return {
    totalInflow,
    totalSpent,
    netSavings: roundMoney(totalInflow - totalSpent),
  };
}

export function calcCcBalance(expenses) {
  const ccExp = sumBy(expenses, (e) => e.method === 'Credit Card' && e.type === 'expense');
  const ccRev = sumBy(expenses, (e) => e.method === 'Credit Card' && e.type === 'reversal');
  const ccInc = sumBy(expenses, (e) => e.method === 'Credit Card' && e.type === 'income');
  const paid = sumBy(expenses, (e) => e.type === 'payment');
  return roundMoney(ccExp - ccRev - paid - ccInc);
}

export function calcSavingsTotal(monthExpenses) {
  const savedExp = sumBy(
    monthExpenses,
    (e) => e.category === 'Savings' && e.type === 'expense',
  );
  const savedRev = sumBy(
    monthExpenses,
    (e) => e.category === 'Savings' && e.type === 'reversal',
  );
  return roundMoney(savedExp - savedRev);
}

export function calcTotalAllocated(budgets) {
  return roundMoney(
    Object.values(budgets || {}).reduce((sum, val) => sum + cleanNum(val), 0),
  );
}

export function calcCategoryStats(monthExpenses, budgets) {
  const categoryStats = {};
  for (const cat of EXPENSE_CATEGORIES) {
    const limit = cleanNum(budgets?.[cat]) || 0;
    if (limit === 0) continue;
    const catSpent = sumBy(
      monthExpenses,
      (e) => e.category === cat && e.type === 'expense',
    );
    const catRev = sumBy(
      monthExpenses,
      (e) => e.category === cat && e.type === 'reversal',
    );
    const spent = roundMoney(catSpent - catRev);
    const remaining = roundMoney(limit - spent);
    const percent = limit > 0 ? (spent / limit) * 100 : 0;
    categoryStats[cat] = { limit, spent, remaining, percent, isOver: remaining < 0 };
  }
  return categoryStats;
}

export function hasBudgetLimits(budgets) {
  return Object.keys(budgets || {})
    .filter((k) => k !== 'Savings')
    .some((cat) => cleanNum(budgets[cat]) > 0);
}

export function groupLedgerByDate(expenses) {
  if (!expenses.length) {
    return { sorted: [], groups: [] };
  }

  const sorted = [...expenses].sort((a, b) => {
    const ta = Number(a.timestamp);
    const tb = Number(b.timestamp);
    const safeA = Number.isFinite(ta) ? ta : 0;
    const safeB = Number.isFinite(tb) ? tb : 0;
    return safeB - safeA || String(b.id ?? '').localeCompare(String(b.id ?? ''));
  });

  const groups = [];
  let lastDate = null;
  sorted.forEach((exp) => {
    const label = exp.displayDate ?? '';
    if (label !== lastDate) {
      groups.push({ title: label, data: [exp] });
      lastDate = label;
    } else {
      groups[groups.length - 1].data.push(exp);
    }
  });
  return { sorted, groups };
}

export function hasRolloverInMonth(expenses, targetYear, targetMonthIndex) {
  return expenses.some((e) => isRolloverTransaction(e, targetYear, targetMonthIndex));
}

/** True when removing this CC expense would make the all-time card balance negative. */
export function wouldCcDeleteCauseNegativeBalance(expenses, editingItem) {
  if (editingItem?.method !== 'Credit Card' || editingItem?.type !== 'expense') {
    return false;
  }
  const without = expenses.filter((e) => e.id !== editingItem.id);
  return calcCcBalance(without) < 0;
}

/** Share of income spent (0–100+). Null when no income configured. */
export function calcSpendRatio(totalInflow, totalSpent) {
  if (totalInflow <= 0) return null;
  return roundMoney((totalSpent / totalInflow) * 100);
}
