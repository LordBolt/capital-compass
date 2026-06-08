import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { cleanNum } from '../utils';
import {
  calcCategoryStats,
  calcGoalCategoryTotal,
  calcMonthTotals,
  calcTotalGoalTransfers,
  roundMoney,
} from './financeMath';
import { filterAndGroupLedger } from './ledgerFilter';
import { calcMonthCategoryTotals } from './yearStats';

const JUNE_CSV_PATH = 'C:/Users/BOLT/Downloads/JuneBackup.csv';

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

function parseJuneBackupCsv(raw) {
  const lines = raw.trim().split(/\r?\n/).slice(1);
  return lines.map((line) => {
    const [id, date, description, amount, type, category, method, month, year] = parseCsvLine(line);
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
      timestamp: new Date(y, m - 1, d, 12, 0, 0).getTime(),
      displayDate: new Date(y, m - 1, d).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
      }),
    };
  });
}

function loadJuneExpenses() {
  const raw = readFileSync(JUNE_CSV_PATH, 'utf8');
  return parseJuneBackupCsv(raw);
}

function sumLegacy(expenses, category) {
  return roundMoney(
    expenses
      .filter((e) => e.category === category && e.type === 'expense')
      .reduce((sum, e) => sum + cleanNum(e.amount), 0),
  );
}

describe('June 2026 backup stress test', () => {
  const expenses = loadJuneExpenses();
  const june = expenses.filter((e) => e.month === 5 && e.year === 2026);

  it('loads 24 June rows from the shared CSV export', () => {
    expect(june).toHaveLength(24);
  });

  it('month totals include legacy categories in spent (rollover is income only)', () => {
    const { totalInflow, totalSpent, netSavings } = calcMonthTotals(june, 5, 2026, '0');
    expect(totalInflow).toBe(75592.74);
    expect(totalSpent).toBe(50257.31);
    expect(netSavings).toBe(25335.43);
  });

  it('maps Irregular spend into Buffer bucket stats', () => {
    const irregular = sumLegacy(june, 'Irregular');
    expect(irregular).toBe(5343);

    const stats = calcCategoryStats(june, { Buffer: '10,000' }, 50000);
    expect(stats.Buffer.spent).toBe(5343);
    expect(stats.Buffer.remaining).toBe(4657);
  });

  it('maps Savings SIP into Wealth goal totals', () => {
    const savings = sumLegacy(june, 'Savings');
    expect(savings).toBe(4500);

    expect(calcGoalCategoryTotal(june, 'Wealth')).toBe(4500);
    expect(calcTotalGoalTransfers(june)).toBe(4500);
  });

  it('year/month breakdown includes migrated legacy buckets', () => {
    const { totals } = calcMonthCategoryTotals(june, 5, 2026);
    expect(totals.Buffer).toBe(5343);
    expect(totals.Wealth).toBe(4500);
    expect(totals.Fixed).toBe(35984);
  });

  it('ledger filter by Buffer finds Irregular rows', () => {
    const { sorted } = filterAndGroupLedger(june, '', { category: 'Buffer' });
    expect(sorted).toHaveLength(6);
    expect(sorted.every((e) => e.category === 'Irregular')).toBe(true);
  });

  it('ledger filter by Wealth finds Savings SIP', () => {
    const { sorted } = filterAndGroupLedger(june, '', { category: 'Wealth' });
    expect(sorted).toHaveLength(1);
    expect(sorted[0].desc).toBe('SIP');
    expect(sorted[0].category).toBe('Savings');
  });
});
