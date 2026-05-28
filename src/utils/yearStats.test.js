import { describe, expect, it } from 'vitest';
import {
  calcYearCategoryTotals,
  calcYearFundingCoverage,
  calcYearHighlights,
  calcYearMonthSummaries,
} from './yearStats';

describe('calcYearCategoryTotals', () => {
  it('sums spending by category for the year', () => {
    const expenses = [
      { year: 2026, month: 0, type: 'expense', category: 'Fixed', amount: '1000' },
      { year: 2026, month: 1, type: 'expense', category: 'Lifestyle', amount: '500' },
      { year: 2026, month: 1, type: 'reversal', category: 'Lifestyle', amount: '100' },
      { year: 2025, month: 0, type: 'expense', category: 'Fixed', amount: '999' },
    ];
    const { totals, grand } = calcYearCategoryTotals(expenses, 2026);
    expect(totals.Fixed).toBe(1000);
    expect(totals.Lifestyle).toBe(400);
    expect(grand).toBe(1400);
  });
});

describe('calcYearHighlights', () => {
  it('picks best savings and heaviest spend months', () => {
    const summaries = [
      { monthIndex: 0, hasData: true, netSavings: 1000, totalSpent: 5000 },
      { monthIndex: 1, hasData: true, netSavings: 3000, totalSpent: 8000 },
      { monthIndex: 2, hasData: false, netSavings: 0, totalSpent: 0 },
    ];
    const h = calcYearHighlights(summaries);
    expect(h.activeCount).toBe(2);
    expect(h.best.monthIndex).toBe(1);
    expect(h.heaviest.monthIndex).toBe(1);
  });

  it('returns empty highlights when no data', () => {
    const summaries = calcYearMonthSummaries([], {}, 2026);
    const h = calcYearHighlights(summaries);
    expect(h.activeCount).toBe(0);
    expect(h.best).toBeNull();
  });
});

describe('calcYearFundingCoverage', () => {
  it('computes planned budgets vs cash-backed capacity', () => {
    const monthlyConfigs = {
      '2026-01': { income: '10000', budgets: { Survival: '6000' } },
      '2026-02': { income: '10000', budgets: { Survival: '6000' } },
    };
    const expenses = [{ year: 2026, month: 0, type: 'expense', category: 'Survival', amount: '8000' }];
    const coverage = calcYearFundingCoverage(expenses, monthlyConfigs, 2026);
    expect(coverage.plannedTotal).toBe(12000);
    expect(coverage.fundableTotal).toBe(8000);
    expect(coverage.coveragePct).toBeCloseTo(66.67, 2);
  });
});
