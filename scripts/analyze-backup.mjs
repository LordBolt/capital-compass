import { readFileSync } from 'node:fs';
import { MONTH_NAMES, normalizeEntryCategory } from '../src/constants.js';
import { cleanNum } from '../src/utils.js';
import { calcMonthTotals, roundMoney, sumBy } from '../src/utils/financeMath.js';

const path = process.argv[2];
if (!path) {
  console.error('Usage: node scripts/analyze-backup.mjs <csv-path>');
  process.exit(1);
}

function parseCsvLine(line) {
  const cells = [];
  let current = '';
  let inQuotes = false;
  for (const ch of line) {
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

function bucketNet(expenses, bucket) {
  const spent = sumBy(
    expenses,
    (e) => normalizeEntryCategory(e.category) === bucket && e.type === 'expense',
  );
  const rev = sumBy(
    expenses,
    (e) => normalizeEntryCategory(e.category) === bucket && e.type === 'reversal',
  );
  return roundMoney(spent - rev);
}

const raw = readFileSync(path, 'utf8');
const expenses = raw
  .trim()
  .split(/\r?\n/)
  .slice(1)
  .map((line) => {
    const [id, date, description, amount, type, category, method, month, year] = parseCsvLine(line);
    const [y, m] = date.split('-').map(Number);
    return {
      id,
      desc: description,
      amount,
      type,
      category,
      month: Number(month),
      year: Number(year),
      date,
      dateMonth: m - 1,
    };
  });

const mismatched = expenses.filter((e) => e.month !== e.dateMonth);

console.log('=== Capital Compass backup analysis ===');
console.log(`Rows: ${expenses.length}`);
console.log(`Legacy Irregular → Buffer: ${expenses.filter((e) => e.category === 'Irregular').length} rows`);
console.log(`Legacy Savings → Wealth: ${expenses.filter((e) => e.category === 'Savings').length} rows`);
console.log(`Shield entries: ${expenses.filter((e) => e.category === 'Shield').length} (new bucket — none in old export)`);
console.log('');
console.log('2026 year totals (normalized read path):');
console.log(`  Buffer: ₹${bucketNet(expenses, 'Buffer').toLocaleString('en-IN')}`);
console.log(`  Wealth: ₹${bucketNet(expenses, 'Wealth').toLocaleString('en-IN')}`);
for (const cat of ['Fixed', 'Survival', 'Lifestyle']) {
  console.log(`  ${cat}: ₹${bucketNet(expenses, cat).toLocaleString('en-IN')}`);
}
console.log('');
console.log('Per-month (uses month field on each row):');
for (let m = 2; m <= 5; m += 1) {
  const monthExpenses = expenses.filter((e) => e.month === m && e.year === 2026);
  const { totalInflow, totalSpent, netSavings } = calcMonthTotals(monthExpenses, m, 2026, '0');
  console.log(
    `  ${MONTH_NAMES[m]}: in ₹${totalInflow.toLocaleString('en-IN')} · out ₹${totalSpent.toLocaleString('en-IN')} · left ₹${netSavings.toLocaleString('en-IN')} · Buffer ₹${bucketNet(monthExpenses, 'Buffer').toLocaleString('en-IN')} · Wealth ₹${bucketNet(monthExpenses, 'Wealth').toLocaleString('en-IN')} (${monthExpenses.length} rows)`,
  );
}
console.log('');
console.log(`Month-field vs calendar-date mismatches: ${mismatched.length}`);
for (const e of mismatched) {
  console.log(
    `  ${e.date} filed under ${MONTH_NAMES[e.month]} — "${e.desc}" ₹${e.amount} [${e.category}]`,
  );
}
