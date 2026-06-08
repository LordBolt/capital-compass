import { getExpenseMonthYear } from './monthKeys';

function escapeCsvCell(value) {
  const s = String(value ?? '');
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function rowToCsv(row) {
  return row.map(escapeCsvCell).join(',');
}

export function expensesToCsv(expenses) {
  const headers = [
    'id',
    'date',
    'description',
    'amount',
    'type',
    'category',
    'method',
    'month',
    'year',
  ];
  const rows = expenses.map((e) => {
    const d = new Date(Number(e.timestamp));
    const isoDate = Number.isFinite(d.getTime())
      ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
      : '';
    const { monthIndex, year } = getExpenseMonthYear(e);
    return [
      e.id,
      isoDate,
      e.desc,
      e.amount,
      e.type,
      e.category,
      e.method ?? '',
      monthIndex,
      year,
    ];
  });
  return [rowToCsv(headers), ...rows.map(rowToCsv)].join('\n');
}

export function downloadCsv(content, filename) {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
