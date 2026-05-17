import { describe, it, expect } from 'vitest';
import {
  formatMonthKey,
  legacyMonthKey,
  resolveMonthlyConfig,
  rolloverTransactionId,
} from './monthKeys';
import { calcMonthTotals, calcCcBalance } from './financeMath';
import { cleanNum, fmt } from '../utils';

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
    const { config, fromLegacy } = resolveMonthlyConfig(configs, 2026, 4);
    expect(fromLegacy).toBe(true);
    expect(config.income).toBe('50000');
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

  it('credit card balance with payment and reversal', () => {
    const expenses = [
      { type: 'expense', method: 'Credit Card', amount: '5000' },
      { type: 'reversal', method: 'Credit Card', amount: '500' },
      { type: 'payment', amount: '2000' },
    ];
    expect(calcCcBalance(expenses)).toBe(2500);
  });

  it('blocks negative cc if over-paid in math', () => {
    const expenses = [
      { type: 'expense', method: 'Credit Card', amount: '1000' },
      { type: 'payment', amount: '1500' },
    ];
    expect(calcCcBalance(expenses)).toBe(-500);
  });
});

describe('utils', () => {
  it('parses Indian number format', () => {
    expect(cleanNum('1,23,456.78')).toBe(123456.78);
  });

  it('formats for display', () => {
    expect(fmt(1234.5)).toMatch(/1,234/);
  });
});
