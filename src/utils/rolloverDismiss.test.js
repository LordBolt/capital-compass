import { describe, expect, it, beforeEach, vi } from 'vitest';
import {
  dismissRolloverForMonth,
  isRolloverDismissed,
  loadDismissedRollovers,
  monthRolloverKey,
} from './rolloverDismiss';

function mockStorage() {
  const store = new Map();
  return {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, val) => store.set(key, String(val)),
    removeItem: (key) => store.delete(key),
    key: (i) => [...store.keys()][i] ?? null,
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
  };
}

describe('rolloverDismiss', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', mockStorage());
    vi.stubGlobal('window', { localStorage: mockStorage() });
  });

  it('tracks dismiss per month independently', () => {
    let set = loadDismissedRollovers();
    set = dismissRolloverForMonth(set, 2026, 3);
    expect(isRolloverDismissed(set, 2026, 3)).toBe(true);
    expect(isRolloverDismissed(set, 2026, 4)).toBe(false);
  });

  it('persists to localStorage', () => {
    dismissRolloverForMonth(new Set(), 2026, 5);
    const reloaded = loadDismissedRollovers();
    expect(reloaded.has(monthRolloverKey(2026, 5))).toBe(true);
  });
});
