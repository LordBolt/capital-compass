import { describe, expect, it } from 'vitest';
import { normalizeEntryCategory } from '../constants';
import { budgetsForDisplay, hasStoredBudgetLimits } from './budgetConfig';

describe('normalizeEntryCategory', () => {
  it('maps legacy template categories to new buckets', () => {
    expect(normalizeEntryCategory('Irregular')).toBe('Buffer');
    expect(normalizeEntryCategory('Savings')).toBe('Wealth');
    expect(normalizeEntryCategory('Shield')).toBe('Shield');
  });
});

describe('budgetConfig', () => {
  it('returns only new bucket keys for display', () => {
    const resolved = budgetsForDisplay({
      Irregular: '3000',
      Savings: '10000',
      Fixed: '5000',
      Buffer: '2000',
    });
    expect(resolved.Buffer).toBe('2000');
    expect(resolved.Wealth).toBe('');
    expect(resolved.Fixed).toBe('5000');
    expect(resolved.Shield).toBe('');
  });

  it('does not map legacy keys into new bucket fields', () => {
    const resolved = budgetsForDisplay({ Irregular: '3000', Savings: '10000' });
    expect(resolved.Buffer).toBe('');
    expect(resolved.Wealth).toBe('');
    expect(resolved.Shield).toBe('');
  });

  it('detects legacy budget limits for reset affordance', () => {
    expect(hasStoredBudgetLimits({ Irregular: '3000' })).toBe(true);
    expect(hasStoredBudgetLimits({ Savings: '10000' })).toBe(true);
    expect(hasStoredBudgetLimits({ Buffer: '1000' })).toBe(true);
    expect(hasStoredBudgetLimits({})).toBe(false);
  });
});
