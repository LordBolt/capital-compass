import { describe, it, expect } from 'vitest';
import { rolloverTransactionId, isRolloverTransaction, matchesMonthYear } from './monthKeys';
import {
  calcMonthTotals,
  calcCcBalance,
  calcCategoryStats,
  calcGoalCategoryTotal,
  calcSpendRatio,
  groupLedgerByDate,
  hasRolloverInMonth,
  wouldCcDeleteCauseNegativeBalance,
  roundMoney,
} from './financeMath';
import { cleanNum } from '../utils';

/**
 * Failure scenarios — things that go wrong with real data, imports, or user input.
 * Each test documents the risk and the expected safe behavior.
 */
describe('failure scenarios — parsing & NaN', () => {
  it('missing or garbage amounts count as zero, not NaN', () => {
    const expenses = [
      { month: 4, year: 2026, type: 'expense', amount: undefined },
      { month: 4, year: 2026, type: 'expense', amount: null },
      { month: 4, year: 2026, type: 'expense', amount: 'not-a-number' },
      { month: 4, year: 2026, type: 'income', amount: '' },
    ];
    const { totalSpent, totalInflow, netSavings } = calcMonthTotals(expenses, 4, 2026, '1,000');
    expect(totalSpent).toBe(0);
    expect(totalInflow).toBe(1000);
    expect(netSavings).toBe(1000);
    expect(Number.isNaN(netSavings)).toBe(false);
  });

  it('float drift is rounded on month totals', () => {
    const expenses = [
      { month: 0, year: 2026, type: 'expense', amount: '0.10' },
      { month: 0, year: 2026, type: 'expense', amount: '0.20' },
    ];
    const { totalSpent, netSavings } = calcMonthTotals(expenses, 0, 2026, '0.10');
    expect(totalSpent).toBe(0.3);
    expect(netSavings).toBe(roundMoney(0.1 - 0.3));
  });
});

describe('failure scenarios — month/year mismatch', () => {
  it('string month/year from Firestore still match filters', () => {
    const expenses = [
      { month: '4', year: '2026', type: 'expense', amount: '500' },
      { month: 4, year: 2026, type: 'expense', amount: '100' },
    ];
    expect(matchesMonthYear(expenses[0], 4, 2026)).toBe(true);
    const { totalSpent } = calcMonthTotals(expenses, 4, 2026, '0');
    expect(totalSpent).toBe(600);
  });

  it('transaction in wrong month field does not leak into viewed month', () => {
    const expenses = [
      { month: 3, year: 2026, type: 'expense', amount: '9999' },
      { month: 4, year: 2026, type: 'expense', amount: '100' },
    ];
    const may = calcMonthTotals(expenses, 4, 2026, '0');
    expect(may.totalSpent).toBe(100);
  });

  it('last day of prior month does not leak into next month export bucket', () => {
    const may31WhileViewingJune = {
      month: 5,
      year: 2026,
      type: 'expense',
      amount: '904',
      timestamp: new Date(2026, 4, 31, 12, 0, 0).getTime(),
    };
    expect(matchesMonthYear(may31WhileViewingJune, 5, 2026)).toBe(false);
    expect(matchesMonthYear(may31WhileViewingJune, 4, 2026)).toBe(true);
    const june = calcMonthTotals([may31WhileViewingJune], 5, 2026, '0');
    expect(june.totalSpent).toBe(0);
    const may = calcMonthTotals([may31WhileViewingJune], 4, 2026, '0');
    expect(may.totalSpent).toBe(904);
  });
});

describe('failure scenarios — payment & card logic', () => {
  it('card settlements do not count as monthly in or out', () => {
    const expenses = [
      { month: 4, year: 2026, type: 'payment', amount: '50,000' },
      { month: 4, year: 2026, type: 'expense', amount: '10,000' },
    ];
    const { totalInflow, totalSpent } = calcMonthTotals(expenses, 4, 2026, '40,000');
    expect(totalInflow).toBe(40000);
    expect(totalSpent).toBe(10000);
  });

  it('cc income (refund to card) reduces balance owed', () => {
    const expenses = [
      { type: 'expense', method: 'Credit Card', amount: '5000' },
      { type: 'income', method: 'Credit Card', amount: '2000' },
    ];
    expect(calcCcBalance(expenses)).toBe(3000);
  });

  it('blocks deleting cc expense at zero balance when a payment still exists', () => {
    const expenses = [
      { id: 'a', type: 'expense', method: 'Credit Card', amount: '1000' },
      { id: 'b', type: 'payment', amount: '1000' },
    ];
    expect(calcCcBalance(expenses)).toBe(0);
    // Removing spend while payment remains → overpayment (−1000); delete payment first.
    expect(wouldCcDeleteCauseNegativeBalance(expenses, expenses[0])).toBe(true);
  });

  it('allows deleting cc expense when nothing was settled yet', () => {
    const expenses = [{ id: 'a', type: 'expense', method: 'Credit Card', amount: '1000' }];
    expect(wouldCcDeleteCauseNegativeBalance(expenses, expenses[0])).toBe(false);
  });

  it('salary via bank transfer does not change card owed', () => {
    const may = { month: 4, year: 2026 };
    const expenses = [
      { ...may, type: 'income', method: 'Bank', category: 'Salary', amount: '80,000' },
      { ...may, type: 'expense', method: 'Credit Card', category: 'Lifestyle', amount: '3,000' },
    ];
    expect(calcCcBalance(expenses)).toBe(3000);
    const { totalInflow, netSavings } = calcMonthTotals(expenses, 4, 2026, '0');
    expect(totalInflow).toBe(80000);
    expect(netSavings).toBe(77000);
  });

  it('upi spend does not affect card balance', () => {
    const expenses = [
      { type: 'expense', method: 'UPI', amount: '99999' },
      { type: 'expense', method: 'Credit Card', amount: '100' },
    ];
    expect(calcCcBalance(expenses)).toBe(100);
  });
});

describe('failure scenarios — refunds & budgets', () => {
  it('refunds larger than spend yield negative spent (more left over)', () => {
    const expenses = [
      { month: 4, year: 2026, type: 'expense', amount: '1000' },
      { month: 4, year: 2026, type: 'reversal', amount: '1500' },
    ];
    const { totalSpent, netSavings } = calcMonthTotals(expenses, 4, 2026, '5000');
    expect(totalSpent).toBe(-500);
    expect(netSavings).toBe(5500);
  });

  it('category with net refunds shows negative spent, not over-budget', () => {
    const stats = calcCategoryStats(
      [
        { type: 'expense', category: 'Fixed', amount: '1000' },
        { type: 'reversal', category: 'Fixed', amount: '2000' },
      ],
      { Fixed: '5000' },
    );
    expect(stats.Fixed.spent).toBe(-1000);
    expect(stats.Fixed.isOver).toBe(false);
    expect(stats.Fixed.remaining).toBe(6000);
    expect(stats.Fixed.usable).toBe(6000);
  });

  it('savings reversals reduce saved total', () => {
    expect(
      calcGoalCategoryTotal(
        [
          { type: 'expense', category: 'Wealth', amount: '10,000' },
          { type: 'reversal', category: 'Wealth', amount: '3,000' },
        ],
        'Wealth',
      ),
    ).toBe(7000);
  });
});

describe('failure scenarios — rollover detection', () => {
  const may = { month: 4, year: 2026, type: 'income', amount: '5000' };

  it('canonical rollover id is detected', () => {
    const e = {
      ...may,
      id: rolloverTransactionId(2026, 4, 2026, 3),
      desc: 'Rollover from APRIL',
    };
    expect(isRolloverTransaction(e, 2026, 4)).toBe(true);
    expect(hasRolloverInMonth([e], 2026, 4)).toBe(true);
  });

  it('legacy APRIL desc is detected', () => {
    const e = { ...may, id: '1740000000000', desc: 'Rollover from APRIL' };
    expect(isRolloverTransaction(e, 2026, 4)).toBe(true);
  });

  it('income titled like rollover but not a month name is NOT detected', () => {
    const e = { ...may, id: '99', desc: 'Rollover from savings account' };
    expect(isRolloverTransaction(e, 2026, 4)).toBe(false);
    expect(hasRolloverInMonth([e], 2026, 4)).toBe(false);
  });

  it('rollover in another month does not block current month', () => {
    const e = {
      month: 3,
      year: 2026,
      type: 'income',
      id: rolloverTransactionId(2026, 3, 2026, 2),
      desc: 'Rollover from MARCH',
    };
    expect(hasRolloverInMonth([e], 2026, 4)).toBe(false);
  });
});

describe('failure scenarios — ledger ordering', () => {
  it('empty month ledger is safe', () => {
    const { sorted, groups } = groupLedgerByDate([]);
    expect(sorted).toEqual([]);
    expect(groups).toEqual([]);
  });

  it('missing timestamp sorts last within same calendar day', () => {
    const may1a = new Date(2026, 4, 1, 10, 0).getTime();
    const may1b = new Date(2026, 4, 1, 18, 0).getTime();
    const { sorted } = groupLedgerByDate([
      { id: 'a', timestamp: may1a, displayDate: '01 May' },
      { id: 'b', displayDate: '01 May' },
      { id: 'c', timestamp: may1b, displayDate: '01 May' },
    ]);
    expect(sorted.map((e) => e.id)).toEqual(['c', 'a', 'b']);
  });

  it('undefined displayDate still groups entries', () => {
    const { groups } = groupLedgerByDate([
      { id: '1', timestamp: 1 },
      { id: '2', timestamp: 2 },
    ]);
    expect(groups).toHaveLength(1);
    expect(groups[0].data).toHaveLength(2);
  });
});

describe('failure scenarios — hero spend ratio', () => {
  it('returns null when no income (avoid divide by zero)', () => {
    expect(calcSpendRatio(0, 500)).toBe(null);
    expect(calcSpendRatio(-100, 50)).toBe(null);
  });

  it('can exceed 100% when overspent', () => {
    expect(calcSpendRatio(10000, 15000)).toBe(150);
  });
});

describe('failure scenarios — large & indian formats', () => {
  it('handles lakh-scale amounts', () => {
    expect(cleanNum('12,34,567.89')).toBe(1234567.89);
    const { netSavings } = calcMonthTotals(
      [{ month: 0, year: 2026, type: 'expense', amount: '12,34,567.89' }],
      0,
      2026,
      '50,00,000',
    );
    expect(netSavings).toBe(roundMoney(5000000 - 1234567.89));
  });
});
