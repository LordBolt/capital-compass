import { describe, it, expect } from 'vitest';
import {
  formatMonthKey,
  legacyMonthKey,
  resolveMonthlyConfig,
  monthlyConfigDocIdsToDelete,
  rolloverTransactionId,
  normalizeImportMonthKey,
} from './monthKeys';
import {
  calcMonthTotals,
  calcCcBalance,
  calcGoalCategoryTotal,
  calcTotalGoalTransfers,
  calcCategoryStats,
  calcGoalBucketStats,
  calcDaySpent,
  filterTodayExpenses,
  hasBudgetLimits,
  groupLedgerByDate,
  hasRolloverInMonth,
  wouldCcDeleteCauseNegativeBalance,
  filterMonthExpenses,
  isBudgetLiquidityConstrained,
  isBucketUsableBelowRemaining,
} from './financeMath';
import { cleanNum, fmt, sanitizeAmountInput, formatAmountInput, liveFormat } from '../utils';

describe('monthKeys', () => {
  it('formats canonical keys', () => {
    expect(formatMonthKey(2026, 0)).toBe('2026-01');
    expect(formatMonthKey(2026, 4)).toBe('2026-05');
    expect(formatMonthKey(2026, 11)).toBe('2026-12');
  });

  it('reads legacy config keys', () => {
    const configs = {
      '2026-4': { income: '50000', budgets: { Fixed: '10000' } },
    };
    const { config, fromLegacy, storageKey } = resolveMonthlyConfig(configs, 2026, 4);
    expect(fromLegacy).toBe(true);
    expect(storageKey).toBe('2026-4');
    expect(config.income).toBe('50000');
  });

  it('lists all stored doc ids when legacy and canonical both exist', () => {
    const configs = {
      '2026-4': { income: '1' },
      '2026-05': { income: '2' },
    };
    expect(monthlyConfigDocIdsToDelete(configs, 2026, 4).sort()).toEqual(['2026-05', '2026-4']);
  });

  it('storageKey points at legacy doc when canonical is missing', () => {
    const configs = { '2026-4': { income: '50000' } };
    const { storageKey } = resolveMonthlyConfig(configs, 2026, 4);
    expect(storageKey).toBe('2026-4');
    expect(monthlyConfigDocIdsToDelete(configs, 2026, 4)).toEqual(['2026-4']);
  });

  it('prefers canonical over legacy', () => {
    const configs = {
      '2026-05': { income: 'canonical' },
      '2026-4': { income: 'legacy' },
    };
    const { config } = resolveMonthlyConfig(configs, 2026, 4);
    expect(config.income).toBe('canonical');
  });

  it('does not use 2026-10 as legacy October', () => {
    const configs = {
      '2026-10': { income: 'november-legacy' },
      '2026-9': { income: 'october-legacy' },
    };
    const oct = resolveMonthlyConfig(configs, 2026, 9);
    expect(oct.config.income).toBe('october-legacy');
    const nov = resolveMonthlyConfig(configs, 2026, 10);
    expect(nov.config.income).toBe('november-legacy');
  });

  it('canonical October wins over legacy November key collision', () => {
    const configs = {
      '2026-10': { income: 'october-canonical' },
    };
    const oct = resolveMonthlyConfig(configs, 2026, 9);
    expect(oct.config.income).toBe('october-canonical');
    expect(oct.fromLegacy).toBe(false);
  });

  it('rollover id is unique per month pair', () => {
    expect(rolloverTransactionId(2026, 4, 2026, 3)).toBe('rollover-2026-4-from-2026-3');
  });

  it('legacy key helper', () => {
    expect(legacyMonthKey(2026, 4)).toBe('2026-4');
  });

  it('normalizes import keys from legacy exports', () => {
    expect(normalizeImportMonthKey('2026-4')).toBe('2026-05');
    expect(normalizeImportMonthKey('2026-05')).toBe('2026-05');
    expect(normalizeImportMonthKey('2026-12')).toBe('2026-12');
    expect(normalizeImportMonthKey('custom')).toBe('custom');
  });
});

describe('financeMath', () => {
  const may = { month: 4, year: 2026 };

  it('sums inflow and net savings', () => {
    const expenses = [
      { ...may, type: 'expense', amount: '1,000', category: 'Food' },
      { ...may, type: 'income', amount: '500', category: 'Gift' },
      { ...may, type: 'reversal', amount: '200', category: 'Food' },
    ];
    const { totalInflow, totalSpent, netSavings } = calcMonthTotals(
      expenses,
      4,
      2026,
      '50,000',
    );
    expect(totalInflow).toBe(50500);
    expect(totalSpent).toBe(800);
    expect(netSavings).toBe(49700);
  });

  it('income receipt methods (UPI, Bank, Cash) do not affect card balance', () => {
    const expenses = [
      { type: 'income', method: 'UPI', amount: '50,000' },
      { type: 'income', method: 'Bank', amount: '10,000' },
      { type: 'income', method: 'Cash', amount: '5,000' },
      { type: 'expense', method: 'Credit Card', amount: '2,000' },
    ];
    expect(calcCcBalance(expenses)).toBe(2000);
    const { totalInflow } = calcMonthTotals(
      expenses.map((e) => ({ ...e, month: 4, year: 2026 })),
      4,
      2026,
      '0',
    );
    expect(totalInflow).toBe(65000);
  });

  it('credit card balance with payment and reversal', () => {
    const expenses = [
      { type: 'expense', method: 'Credit Card', amount: '5000' },
      { type: 'reversal', method: 'Credit Card', amount: '500' },
      { type: 'payment', amount: '2000' },
    ];
    expect(calcCcBalance(expenses)).toBe(2500);
  });

  it('allows negative cc when over-paid', () => {
    const expenses = [
      { type: 'expense', method: 'Credit Card', amount: '1000' },
      { type: 'payment', amount: '1500' },
    ];
    expect(calcCcBalance(expenses)).toBe(-500);
  });

  it('tracks goal category net', () => {
    const monthExpenses = [
      { type: 'expense', category: 'Wealth', amount: '5,000' },
      { type: 'reversal', category: 'Wealth', amount: '1,000' },
      { type: 'expense', category: 'Shield', amount: '2,000' },
    ];
    expect(calcGoalCategoryTotal(monthExpenses, 'Wealth')).toBe(4000);
    expect(calcGoalCategoryTotal(monthExpenses, 'Shield')).toBe(2000);
    expect(calcTotalGoalTransfers(monthExpenses)).toBe(6000);
  });

  it('counts legacy Savings and Irregular toward Wealth and Buffer', () => {
    const monthExpenses = [
      { type: 'expense', category: 'Savings', amount: '4,500' },
      { type: 'expense', category: 'Irregular', amount: '1,400' },
      { type: 'reversal', category: 'Irregular', amount: '200' },
    ];
    expect(calcGoalCategoryTotal(monthExpenses, 'Wealth')).toBe(4500);
    const stats = calcCategoryStats(monthExpenses, { Buffer: '5,000' });
    expect(stats.Buffer.spent).toBe(1200);
  });

  it('builds category stats with over-budget flag', () => {
    const monthExpenses = [
      { type: 'expense', category: 'Lifestyle', amount: '3,000' },
      { type: 'reversal', category: 'Lifestyle', amount: '500' },
    ];
    const stats = calcCategoryStats(monthExpenses, { Lifestyle: '2,000' });
    expect(stats.Lifestyle.spent).toBe(2500);
    expect(stats.Lifestyle.isOver).toBe(true);
    expect(stats.Lifestyle.remaining).toBe(-500);
    expect(stats.Lifestyle.usable).toBe(0);
  });

  it('caps bucket usable by month net savings', () => {
    const monthExpenses = [{ type: 'expense', category: 'Survival', amount: '5,000' }];
    const stats = calcCategoryStats(monthExpenses, { Survival: '8,000' }, 1500);
    expect(stats.Survival.remaining).toBe(3000);
    expect(stats.Survival.usable).toBe(1500);
  });

  it('detects when proportional view is needed', () => {
    const constrained = calcCategoryStats(
      [
        { type: 'expense', category: 'Survival', amount: '5,000' },
        { type: 'expense', category: 'Lifestyle', amount: '3,000' },
      ],
      { Survival: '8,000', Lifestyle: '7,000' },
      3000,
    );
    expect(isBudgetLiquidityConstrained(constrained)).toBe(true);
    expect(isBucketUsableBelowRemaining(constrained.Survival)).toBe(true);

    const full = calcCategoryStats(
      [{ type: 'expense', category: 'Survival', amount: '1,000' }],
      { Survival: '8,000' },
      50000,
    );
    expect(isBudgetLiquidityConstrained(full)).toBe(false);
    expect(isBucketUsableBelowRemaining(full.Survival)).toBe(false);
  });

  it('distributes usable proportionally across buckets', () => {
    const monthExpenses = [
      { type: 'expense', category: 'Survival', amount: '5,000' },
      { type: 'expense', category: 'Lifestyle', amount: '3,000' },
    ];
    const stats = calcCategoryStats(
      monthExpenses,
      { Survival: '8,000', Lifestyle: '7,000' },
      3000,
    );
    expect(stats.Survival.remaining).toBe(3000);
    expect(stats.Lifestyle.remaining).toBe(4000);
    expect(stats.Survival.usable).toBeCloseTo(1285.71, 2);
    expect(stats.Lifestyle.usable).toBeCloseTo(1714.29, 2);
    expect(stats.Survival.usable + stats.Lifestyle.usable).toBe(3000);
  });

  it('detects spending budget limits but not goal buckets alone', () => {
    expect(hasBudgetLimits({ Wealth: '10,000' })).toBe(false);
    expect(hasBudgetLimits({ Shield: '5,000' })).toBe(false);
    expect(hasBudgetLimits({ Fixed: '5,000' })).toBe(true);
    expect(hasBudgetLimits({ Buffer: '2,000' })).toBe(true);
  });

  it('groups ledger by calendar day with weekday in title', () => {
    const may1a = new Date(2026, 4, 1, 10, 0).getTime();
    const may1b = new Date(2026, 4, 1, 18, 0).getTime();
    const may2 = new Date(2026, 4, 2, 9, 0).getTime();
    const expenses = [
      { id: '2', timestamp: may1b, displayDate: '01 May' },
      { id: '1', timestamp: may1a, displayDate: '01 May' },
      { id: '3', timestamp: may2, displayDate: '02 May' },
    ];
    const { sorted, groups } = groupLedgerByDate(expenses);
    expect(sorted.map((e) => e.id)).toEqual(['3', '2', '1']);
    expect(groups).toHaveLength(2);
    expect(groups[0].title).toMatch(/02 May, \w{3}/);
    expect(groups[1].title).toMatch(/01 May, \w{3}/);
    expect(groups[0].data).toHaveLength(1);
    expect(groups[1].data).toHaveLength(2);
  });

  it('detects rollover income for a month', () => {
    const expenses = [
      {
        id: rolloverTransactionId(2026, 4, 2026, 3),
        type: 'income',
        month: 4,
        year: 2026,
        amount: '1000',
        desc: 'Rollover from APRIL',
      },
    ];
    expect(hasRolloverInMonth(expenses, 2026, 4)).toBe(true);
    expect(hasRolloverInMonth(expenses, 2026, 5)).toBe(false);
  });

  it('ignores income with rollover-like desc but invalid month name', () => {
    const expenses = [
      {
        id: 'manual-1',
        type: 'income',
        month: 4,
        year: 2026,
        amount: '1000',
        desc: 'Rollover from savings',
      },
    ];
    expect(hasRolloverInMonth(expenses, 2026, 4)).toBe(false);
  });

  it('blocks cc expense delete when balance would go negative', () => {
    const expenses = [
      { id: 'a', type: 'expense', method: 'Credit Card', amount: '1000' },
      { id: 'b', type: 'payment', amount: '1500' },
    ];
    expect(wouldCcDeleteCauseNegativeBalance(expenses, expenses[0])).toBe(true);
    expect(wouldCcDeleteCauseNegativeBalance(expenses, { id: 'x', type: 'expense' })).toBe(false);
  });

  it('filters month expenses', () => {
    const expenses = [
      { month: 4, year: 2026 },
      { month: 3, year: 2026 },
      { month: 4, year: 2025 },
    ];
    expect(filterMonthExpenses(expenses, 4, 2026)).toHaveLength(1);
  });
});

describe('savings bucket stats', () => {
  it('tracks progress toward savings limit', () => {
    const stats = calcGoalBucketStats(8000, { Wealth: '10000' }, 'Wealth');
    expect(stats.spent).toBe(8000);
    expect(stats.remaining).toBe(2000);
    expect(stats.goalMet).toBe(false);
  });

  it('returns null when no savings limit', () => {
    expect(calcGoalBucketStats(5000, {}, 'Shield')).toBeNull();
  });
});

describe('daily spending helpers', () => {
  const ref = new Date(2026, 5, 6);

  it('filters entries for a calendar day', () => {
    const expenses = [
      { timestamp: new Date(2026, 5, 6, 14, 0).getTime(), type: 'expense', amount: '100' },
      { timestamp: new Date(2026, 5, 5, 14, 0).getTime(), type: 'expense', amount: '50' },
    ];
    expect(filterTodayExpenses(expenses, ref)).toHaveLength(1);
    expect(calcDaySpent(expenses, ref)).toBe(100);
  });
});

describe('utils', () => {
  it('parses Indian number format', () => {
    expect(cleanNum('1,23,456.78')).toBe(123456.78);
  });

  it('returns zero for invalid numbers', () => {
    expect(cleanNum(undefined)).toBe(0);
    expect(cleanNum('abc')).toBe(0);
    expect(Number.isNaN(cleanNum('x'))).toBe(false);
  });

  it('formats for display', () => {
    expect(fmt(1234.5)).toMatch(/1,234/);
  });
});

describe('amount input formatting', () => {
  it('strips leading zeros while typing', () => {
    expect(sanitizeAmountInput('05')).toBe('5');
    expect(sanitizeAmountInput('007')).toBe('7');
    expect(sanitizeAmountInput('0')).toBe('0');
    expect(sanitizeAmountInput('0.5')).toBe('0.5');
  });

  it('does not insert commas while typing', () => {
    expect(sanitizeAmountInput('18500')).toBe('18500');
    expect(sanitizeAmountInput('1,850')).toBe('1850');
  });

  it('adds Indian commas on blur formatting only', () => {
    expect(formatAmountInput('18500')).toBe('18,500');
    expect(liveFormat('1234567')).toBe('12,34,567');
  });

  it('caps decimal places at two', () => {
    expect(sanitizeAmountInput('12.345')).toBe('12.34');
  });
});
