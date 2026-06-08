import {
  ALL_BUDGET_CATEGORIES,
  EXPENSE_CATEGORIES,
  GOAL_CATEGORIES,
  normalizeEntryCategory,
} from '../constants.js';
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

export function calcGoalCategoryTotal(monthExpenses, category) {
  const savedExp = sumBy(
    monthExpenses,
    (e) => normalizeEntryCategory(e.category) === category && e.type === 'expense',
  );
  const savedRev = sumBy(
    monthExpenses,
    (e) => normalizeEntryCategory(e.category) === category && e.type === 'reversal',
  );
  return roundMoney(savedExp - savedRev);
}

export function calcTotalGoalTransfers(monthExpenses) {
  return roundMoney(
    GOAL_CATEGORIES.reduce((sum, cat) => sum + calcGoalCategoryTotal(monthExpenses, cat), 0),
  );
}

export function calcTotalAllocated(budgets) {
  return roundMoney(
    ALL_BUDGET_CATEGORIES.reduce((sum, cat) => sum + cleanNum(budgets?.[cat] || 0), 0),
  );
}

function allocateUsableByLiquidity(rawStats, monthNetSavings) {
  const monthUsable = roundMoney(Math.max(0, monthNetSavings));
  const entries = Object.entries(rawStats);
  const totalRemaining = roundMoney(
    entries.reduce((sum, [, stats]) => sum + Math.max(stats.remaining, 0), 0),
  );

  if (entries.length === 0) return rawStats;
  if (monthUsable >= totalRemaining) {
    const full = {};
    for (const [cat, stats] of entries) {
      full[cat] = { ...stats, usable: roundMoney(Math.max(stats.remaining, 0)) };
    }
    return full;
  }

  const allocated = {};
  const parts = entries.map(([cat, stats]) => {
    const remaining = Math.max(stats.remaining, 0);
    if (remaining <= 0 || totalRemaining <= 0 || monthUsable <= 0) {
      return { cat, usable: 0, remainder: 0 };
    }
    const exact = (monthUsable * remaining) / totalRemaining;
    const usable = Math.floor(exact * 100) / 100;
    return { cat, usable, remainder: exact - usable };
  });

  let assigned = roundMoney(parts.reduce((sum, p) => sum + p.usable, 0));
  let centsLeft = Math.round((monthUsable - assigned) * 100);

  parts
    .sort((a, b) => b.remainder - a.remainder)
    .forEach((p) => {
      if (centsLeft <= 0 || p.usable <= 0 && p.remainder <= 0) return;
      p.usable = roundMoney(p.usable + 0.01);
      centsLeft -= 1;
    });

  for (const [cat, stats] of entries) {
    const part = parts.find((p) => p.cat === cat);
    allocated[cat] = { ...stats, usable: roundMoney(part?.usable || 0) };
  }
  return allocated;
}

export function calcCategoryStats(monthExpenses, budgets, monthNetSavings = Number.POSITIVE_INFINITY) {
  const rawStats = {};
  for (const cat of EXPENSE_CATEGORIES) {
    const limit = cleanNum(budgets?.[cat]) || 0;
    if (limit === 0) continue;
    const catSpent = sumBy(
      monthExpenses,
      (e) => normalizeEntryCategory(e.category) === cat && e.type === 'expense',
    );
    const catRev = sumBy(
      monthExpenses,
      (e) => normalizeEntryCategory(e.category) === cat && e.type === 'reversal',
    );
    const spent = roundMoney(catSpent - catRev);
    const remaining = roundMoney(limit - spent);
    const percent = limit > 0 ? (spent / limit) * 100 : 0;
    rawStats[cat] = { limit, spent, remaining, percent, isOver: remaining < 0 };
  }
  return allocateUsableByLiquidity(rawStats, monthNetSavings);
}

export function hasBudgetLimits(budgets) {
  return EXPENSE_CATEGORIES.some((cat) => cleanNum(budgets?.[cat] || 0) > 0);
}

/** Sum of positive bucket headroom across categories. */
export function totalBucketRemaining(categoryStats) {
  return roundMoney(
    Object.values(categoryStats || {}).reduce(
      (sum, stats) => sum + Math.max(stats?.remaining ?? 0, 0),
      0,
    ),
  );
}

/** True when month cash is split across buckets (usable < total bucket left). */
export function isBudgetLiquidityConstrained(categoryStats) {
  const remaining = totalBucketRemaining(categoryStats);
  if (remaining <= 0) return false;
  const totalUsable = roundMoney(
    Object.values(categoryStats || {}).reduce((sum, stats) => sum + (stats?.usable ?? 0), 0),
  );
  return totalUsable < remaining;
}

/** True when this bucket's share of cash is below its budget headroom. */
export function isBucketUsableBelowRemaining(stats) {
  if (!stats) return false;
  const bucketLeft = roundMoney(Math.max(stats.remaining, 0));
  return bucketLeft > 0 && roundMoney(stats.usable) < bucketLeft;
}

function ledgerDayKey(timestamp) {
  const d = new Date(Number(timestamp));
  if (!Number.isFinite(d.getTime())) return '';
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

export function formatLedgerGroupTitle(timestamp, fallbackDisplayDate = '') {
  const d = new Date(Number(timestamp));
  if (!Number.isFinite(d.getTime())) return fallbackDisplayDate;
  const datePart = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
  const dayPart = d.toLocaleDateString('en-IN', { weekday: 'short' });
  return `${datePart}, ${dayPart}`;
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
  let lastDayKey = null;
  sorted.forEach((exp) => {
    const dayKey = ledgerDayKey(exp.timestamp) || (exp.displayDate ?? '');
    const label = formatLedgerGroupTitle(exp.timestamp, exp.displayDate ?? '');
    if (dayKey !== lastDayKey) {
      groups.push({ title: label, data: [exp] });
      lastDayKey = dayKey;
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

/** Goal-bucket progress from logged entries vs month limit (display only). */
export function calcGoalBucketStats(totalLogged, budgets, category) {
  const limit = cleanNum(budgets?.[category]) || 0;
  if (limit <= 0) return null;
  const spent = roundMoney(totalLogged);
  const remaining = roundMoney(limit - spent);
  return {
    limit,
    spent,
    remaining,
    percent: limit > 0 ? (spent / limit) * 100 : 0,
    isOver: remaining < 0,
    goalMet: spent >= limit,
  };
}

/** Entries whose timestamp falls on the reference calendar day. */
export function filterTodayExpenses(expenses, referenceDate = new Date()) {
  const ref = referenceDate;
  return expenses.filter((e) => {
    const ts = Number(e.timestamp);
    if (!Number.isFinite(ts)) return false;
    const d = new Date(ts);
    return (
      d.getDate() === ref.getDate() &&
      d.getMonth() === ref.getMonth() &&
      d.getFullYear() === ref.getFullYear()
    );
  });
}

/** Total outflow (expense minus reversal) for entries on a calendar day. */
export function calcDaySpent(expenses, referenceDate = new Date()) {
  const dayEntries = filterTodayExpenses(expenses, referenceDate);
  const spent = sumBy(dayEntries, (e) => e.type === 'expense');
  const rev = sumBy(dayEntries, (e) => e.type === 'reversal');
  return roundMoney(spent - rev);
}
