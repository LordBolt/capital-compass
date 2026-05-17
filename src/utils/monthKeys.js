/** Canonical Firestore key: 2026-05 (1-based month, zero-padded). */
export function formatMonthKey(year, monthIndex) {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
}

/** Legacy bug format: 2026-4 (0-based month, unpadded). */
export function legacyMonthKey(year, monthIndex) {
  return `${year}-${monthIndex}`;
}

export function getPrevMonth(monthIndex, year) {
  if (monthIndex === 0) return { monthIndex: 11, year: year - 1 };
  return { monthIndex: monthIndex - 1, year };
}

export function isCurrentMonth(monthIndex, year) {
  const now = new Date();
  return now.getMonth() === monthIndex && now.getFullYear() === year;
}

const emptyConfig = () => ({ income: '', budgets: {} });

/**
 * Reads month config from canonical or legacy keys.
 * Legacy Nov used "2026-10" (0-based index 10) which collides with canonical October "2026-10".
 * October (monthIndex 9) prefers legacy "YYYY-9" before canonical "YYYY-10".
 */
export function resolveMonthlyConfig(configs, year, monthIndex) {
  const canonical = formatMonthKey(year, monthIndex);

  if (monthIndex === 9) {
    const octLegacy = `${year}-9`;
    if (configs[octLegacy]) {
      return { key: canonical, config: configs[octLegacy], fromLegacy: true };
    }
    if (configs[canonical]) {
      return { key: canonical, config: configs[canonical], fromLegacy: false };
    }
    return { key: canonical, config: emptyConfig(), fromLegacy: false };
  }

  if (configs[canonical]) {
    return { key: canonical, config: configs[canonical], fromLegacy: false };
  }

  if (monthIndex <= 8) {
    const leg = legacyMonthKey(year, monthIndex);
    if (configs[leg]) {
      return { key: canonical, config: configs[leg], fromLegacy: true };
    }
  }

  if (monthIndex === 10 && configs[`${year}-10`]) {
    return { key: canonical, config: configs[`${year}-10`], fromLegacy: true };
  }

  if (monthIndex === 11 && configs[`${year}-11`]) {
    return { key: canonical, config: configs[`${year}-11`], fromLegacy: true };
  }

  return { key: canonical, config: emptyConfig(), fromLegacy: false };
}

/** Stable id for a rollover into a given month. */
export function rolloverTransactionId(targetYear, targetMonthIndex, fromYear, fromMonthIndex) {
  return `rollover-${targetYear}-${targetMonthIndex}-from-${fromYear}-${fromMonthIndex}`;
}

export function isRolloverTransaction(expense, targetYear, targetMonthIndex) {
  if (!expense || expense.type !== 'income') return false;
  if (expense.month !== targetMonthIndex || expense.year !== targetYear) return false;
  if (typeof expense.id === 'string' && expense.id.startsWith('rollover-')) return true;
  return typeof expense.desc === 'string' && expense.desc.startsWith('Rollover from ');
}
