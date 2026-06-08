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

export const emptyMonthConfig = () => ({ income: '', budgets: {} });

const emptyConfig = emptyMonthConfig;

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
      return {
        key: canonical,
        storageKey: octLegacy,
        config: configs[octLegacy],
        fromLegacy: true,
      };
    }
    if (configs[canonical]) {
      return { key: canonical, storageKey: canonical, config: configs[canonical], fromLegacy: false };
    }
    return { key: canonical, storageKey: canonical, config: emptyConfig(), fromLegacy: false };
  }

  if (configs[canonical]) {
    return { key: canonical, storageKey: canonical, config: configs[canonical], fromLegacy: false };
  }

  if (monthIndex <= 8) {
    const leg = legacyMonthKey(year, monthIndex);
    if (configs[leg]) {
      return { key: canonical, storageKey: leg, config: configs[leg], fromLegacy: true };
    }
  }

  if (monthIndex === 10 && configs[`${year}-10`]) {
    return {
      key: canonical,
      storageKey: `${year}-10`,
      config: configs[`${year}-10`],
      fromLegacy: true,
    };
  }

  if (monthIndex === 11 && configs[`${year}-11`]) {
    return {
      key: canonical,
      storageKey: `${year}-11`,
      config: configs[`${year}-11`],
      fromLegacy: true,
    };
  }

  return { key: canonical, storageKey: canonical, config: emptyConfig(), fromLegacy: false };
}

/** Firestore doc ids to remove when clearing a month (all known key shapes for that month). */
export function monthlyConfigDocIdsToDelete(configs, year, monthIndex) {
  const canonical = formatMonthKey(year, monthIndex);
  const candidates = [canonical];
  if (monthIndex <= 8) candidates.push(legacyMonthKey(year, monthIndex));
  if (monthIndex === 9) candidates.push(`${year}-9`);
  if (monthIndex === 10) candidates.push(`${year}-10`);
  if (monthIndex === 11) candidates.push(`${year}-11`);
  return [...new Set(candidates.filter((id) => configs[id]))];
}

/** Stable id for a rollover into a given month. */
export function rolloverTransactionId(targetYear, targetMonthIndex, fromYear, fromMonthIndex) {
  return `rollover-${targetYear}-${targetMonthIndex}-from-${fromYear}-${fromMonthIndex}`;
}

/**
 * Calendar month for an entry. Prefers local timestamp (source of truth);
 * falls back to stored month/year when timestamp is missing (imports / legacy).
 */
export function getExpenseMonthYear(expense) {
  const ts = Number(expense?.timestamp);
  if (Number.isFinite(ts) && ts > 0) {
    const d = new Date(ts);
    if (Number.isFinite(d.getTime())) {
      return { monthIndex: d.getMonth(), year: d.getFullYear() };
    }
  }
  return {
    monthIndex: Number(expense?.month),
    year: Number(expense?.year),
  };
}

/** Align stored month/year with the entry's calendar date before persisting. */
export function syncExpenseMonthFields(expense) {
  if (!expense || typeof expense !== 'object') return expense;
  const { monthIndex, year } = getExpenseMonthYear(expense);
  return { ...expense, month: monthIndex, year };
}

/** True when an entry belongs to the viewed calendar month. */
export function matchesMonthYear(expense, monthIndex, year) {
  const { monthIndex: m, year: y } = getExpenseMonthYear(expense);
  return m === monthIndex && y === year;
}

const ROLLOVER_DESC_LEGACY =
  /^Rollover from (JANUARY|FEBRUARY|MARCH|APRIL|MAY|JUNE|JULY|AUGUST|SEPTEMBER|OCTOBER|NOVEMBER|DECEMBER)$/;

export function isRolloverTransaction(expense, targetYear, targetMonthIndex) {
  if (!expense || expense.type !== 'income') return false;
  if (!matchesMonthYear(expense, targetMonthIndex, targetYear)) return false;
  if (typeof expense.id === 'string' && expense.id.startsWith('rollover-')) return true;
  return typeof expense.desc === 'string' && ROLLOVER_DESC_LEGACY.test(expense.desc.trim());
}

/** Normalize month keys from older JSON exports before writing to Firestore. */
export function normalizeImportMonthKey(key) {
  const m = key.match(/^(\d{4})-(\d{1,2})$/);
  if (!m) return key;
  const y = Number(m[1]);
  const p = Number(m[2]);
  if (p <= 11 && key.length < 7) return formatMonthKey(y, p);
  if (p >= 1 && p <= 12) return formatMonthKey(y, p - 1);
  return key;
}
