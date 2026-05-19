const STORAGE_KEY = 'cc-rollover-dismissed';
const LEGACY_PREFIX = 'cc-rollover-dismiss-';

export function monthRolloverKey(year, monthIndex) {
  return `${year}-${monthIndex}`;
}

export function loadDismissedRollovers() {
  if (typeof window === 'undefined') return new Set();

  const set = new Set();

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const list = JSON.parse(raw);
      if (Array.isArray(list)) {
        list.forEach((k) => typeof k === 'string' && set.add(k));
      }
    }
  } catch {
    /* ignore */
  }

  try {
    const legacy = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (key?.startsWith(LEGACY_PREFIX) && key !== STORAGE_KEY) {
        const id = key.slice(LEGACY_PREFIX.length);
        if (/^\d+-\d+$/.test(id)) {
          set.add(id);
          legacy.push(key);
        }
      }
    }
    legacy.forEach((key) => localStorage.removeItem(key));
    if (legacy.length > 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...set]));
    }
  } catch {
    /* ignore */
  }

  return set;
}

export function saveDismissedRollovers(set) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify([...set]));
}

export function isRolloverDismissed(set, year, monthIndex) {
  return set.has(monthRolloverKey(year, monthIndex));
}

export function dismissRolloverForMonth(set, year, monthIndex) {
  const next = new Set(set);
  next.add(monthRolloverKey(year, monthIndex));
  saveDismissedRollovers(next);
  return next;
}
