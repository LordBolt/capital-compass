import { describe, expect, it } from 'vitest';
import { isOfflineForSync, shouldQueueWrite } from './pendingSyncStorage';

describe('pendingSyncStorage', () => {
  it('shouldQueueWrite handles network and timeout errors', () => {
    if (typeof navigator !== 'undefined') {
      Object.defineProperty(navigator, 'onLine', { configurable: true, value: true });
    }
    expect(shouldQueueWrite({ code: 'unavailable' })).toBe(true);
    expect(shouldQueueWrite({ message: 'Failed to fetch' })).toBe(true);
    expect(shouldQueueWrite({ message: 'Write timed out' })).toBe(true);
    expect(shouldQueueWrite({ message: 'permission-denied' })).toBe(false);
  });

  it('isOfflineForSync reflects navigator.onLine when available', () => {
    if (typeof navigator === 'undefined') {
      expect(isOfflineForSync()).toBe(false);
      return;
    }
    const original = navigator.onLine;
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: false });
    expect(isOfflineForSync()).toBe(true);
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: original });
  });
});
