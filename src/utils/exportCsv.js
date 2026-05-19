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
    const d = new Date(e.timestamp);
    const isoDate = Number.isFinite(d.getTime())
      ? d.toISOString().slice(0, 10)
      : '';
    return [
      e.id,
      isoDate,
      e.desc,
      e.amount,
      e.type,
      e.category,
      e.method ?? '',
      e.month,
      e.year,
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
