import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MONTH_NAMES, normalizeEntryCategory } from '../constants';
import { cleanNum } from '../utils';
import {
  calcCategoryStats,
  calcGoalCategoryTotal,
  calcMonthTotals,
  calcTotalGoalTransfers,
  roundMoney,
} from './financeMath';
import { filterAndGroupLedger } from './ledgerFilter';
import { calcYearCategoryTotals } from './yearStats';

const FULL_BACKUP_PATH = 'C:/Users/BOLT/Downloads/CapitalCompass_All_1780929399614.csv';

function parseCsvLine(line) {
  const cells = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
      continue;
    }
    if (ch === ',' && !inQuotes) {
      cells.push(current);
      current = '';
      continue;
    }
    current += ch;
  }
  cells.push(current);
  return cells;
}

function parseBackupCsv(raw) {
  return raw
    .trim()
    .split(/\r?\n/)
    .slice(1)
    .map((line) => {
      const [id, date, description, amount, type, category, method, month, year] =
        parseCsvLine(line);
      const [y, m, d] = date.split('-').map(Number);
      return {
        id,
        desc: description,
        amount,
        type,
        category,
        method,
        month: Number(month),
        year: Number(year),
        date,
        timestamp: new Date(y, m - 1, d, 12, 0, 0).getTime(),
      };
    });
}

function loadBackup() {
  return parseBackupCsv(readFileSync(FULL_BACKUP_PATH, 'utf8'));
}

function sumCategory(expenses, category, type = 'expense') {
  return roundMoney(
    expenses
      .filter((e) => e.category === category && e.type === type)
      .reduce((s, e) => s + cleanNum(e.amount), 0),
  );
}

function monthMismatch(expense) {
  const [y, m] = expense.date.split('-').map(Number);
  const dateMonthIndex = m - 1;
  return expense.month !== dateMonthIndex || expense.year !== y;
}

describe('full legacy backup stress test', () => {
  const expenses = loadBackup();

  it('loads 144 transactions from the full export', () => {
    expect(expenses).toHaveLength(144);
  });

  it('only uses legacy renamed categories plus current bucket names', () => {
    const categories = [...new Set(expenses.map((e) => e.category))].sort();
    expect(categories).toEqual([
      'Fixed',
      'Gift',
      'Irregular',
      'Lifestyle',
      'Other',
      'Salary',
      'Savings',
      'Survival',
    ]);
    expect(categories).not.toContain('Buffer');
    expect(categories).not.toContain('Wealth');
    expect(categories).not.toContain('Shield');
  });

  it('maps all legacy spend into Buffer and Wealth on read', () => {
    const irregular = expenses.filter((e) => e.category === 'Irregular');
    const savings = expenses.filter((e) => e.category === 'Savings');

    expect(irregular).toHaveLength(22);
    expect(savings).toHaveLength(4);

    const year = calcYearCategoryTotals(expenses, 2026);
    expect(year.totals.Buffer).toBeGreaterThan(0);
    expect(year.totals.Wealth).toBeGreaterThan(0);
    expect(year.totals.Buffer).toBe(
      roundMoney(
        irregular
          .filter((e) => e.type === 'expense')
          .reduce((s, e) => s + cleanNum(e.amount), 0) -
          irregular
            .filter((e) => e.type === 'reversal')
            .reduce((s, e) => s + cleanNum(e.amount), 0),
      ),
    );
    expect(year.totals.Wealth).toBe(
      savings.filter((e) => e.type === 'expense').reduce((s, e) => s + cleanNum(e.amount), 0),
    );
  });

  it('April (month=3) legacy buckets match after normalization', () => {
    const april = expenses.filter((e) => e.month === 3 && e.year === 2026);
    expect(april.length).toBeGreaterThan(50);

    const bufferRaw = sumCategory(april, 'Irregular');
    const wealthRaw = sumCategory(april, 'Savings');
    expect(calcGoalCategoryTotal(april, 'Wealth')).toBe(wealthRaw);
    const stats = calcCategoryStats(april, { Buffer: '50,000' }, 100000);
    expect(stats.Buffer.spent).toBe(bufferRaw);
  });

  it('May (month=4) includes Irregular reversal in Buffer stats', () => {
    const may = expenses.filter((e) => e.month === 4 && e.year === 2026);
    const bufferExp = sumCategory(may, 'Irregular', 'expense');
    const bufferRev = sumCategory(may, 'Irregular', 'reversal');
    const stats = calcCategoryStats(may, { Buffer: '100,000' }, 200000);
    expect(stats.Buffer.spent).toBe(roundMoney(bufferExp - bufferRev));
    expect(bufferRev).toBe(2055);
  });

  it('ledger filters find all legacy rows by new bucket names', () => {
    const bufferRows = filterAndGroupLedger(expenses, '', { category: 'Buffer' }).sorted;
    const wealthRows = filterAndGroupLedger(expenses, '', { category: 'Wealth' }).sorted;
    expect(bufferRows).toHaveLength(22);
    expect(wealthRows).toHaveLength(4);
    expect(bufferRows.every((e) => e.category === 'Irregular')).toBe(true);
    expect(wealthRows.every((e) => e.category === 'Savings')).toBe(true);
  });

  it('documents month-field vs calendar-date mismatches from older app', () => {
    const mismatched = expenses.filter(monthMismatch);
    expect(mismatched.length).toBeGreaterThan(0);

    const byMonth = {};
    for (const e of mismatched) {
      const key = `${MONTH_NAMES[e.month]} ${e.year}`;
      byMonth[key] = (byMonth[key] ?? 0) + 1;
    }

    // Known spillover: last day of prior month logged while viewing next month.
    expect(byMonth['April 2026']).toBeGreaterThanOrEqual(1);
    expect(byMonth['June 2026']).toBeGreaterThanOrEqual(2);
  });

  it('month totals still use month field (not calendar date) for bucketing', () => {
    const april = expenses.filter((e) => e.month === 3 && e.year === 2026);
    const { totalSpent } = calcMonthTotals(april, 3, 2026, '0');
    const manual = roundMoney(
      april
        .filter((e) => e.type === 'expense')
        .reduce((s, e) => s + cleanNum(e.amount), 0) -
        april.filter((e) => e.type === 'reversal').reduce((s, e) => s + cleanNum(e.amount), 0),
    );
    expect(totalSpent).toBe(manual);
  });

  it('saved total across goal buckets includes legacy Savings', () => {
    const june = expenses.filter((e) => e.month === 5 && e.year === 2026);
    expect(calcTotalGoalTransfers(june)).toBe(4500);
  });

  it('every legacy row normalizes to a current bucket name', () => {
    for (const e of expenses) {
      if (e.category === 'Irregular') {
        expect(normalizeEntryCategory(e.category)).toBe('Buffer');
      }
      if (e.category === 'Savings') {
        expect(normalizeEntryCategory(e.category)).toBe('Wealth');
      }
    }
  });
});
