import { describe, expect, it } from 'vitest';
import {
  calcMonthCategoryTotals,
  calcYearCategoryTotals,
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

describe('calcMonthCategoryTotals', () => {
  it('sums spending by category for one month', () => {
    const expenses = [
      { year: 2026, month: 0, type: 'expense', category: 'Fixed', amount: '1000' },
      { year: 2026, month: 0, type: 'expense', category: 'Survival', amount: '200' },
      { year: 2026, month: 1, type: 'expense', category: 'Fixed', amount: '500' },
    ];
    const { totals, grand } = calcMonthCategoryTotals(expenses, 0, 2026);
    expect(totals.Fixed).toBe(1000);
    expect(totals.Survival).toBe(200);
    expect(grand).toBe(1200);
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

