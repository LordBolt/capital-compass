import { describe, expect, it, beforeEach, vi } from 'vitest';
import {
  clearAuthSession,
  hasAuthSession,
  loadAuthSession,
  saveAuthSession,
} from './authSessionStorage';

function mockStorage() {
  const store = new Map();
  return {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, value),
    removeItem: (key) => store.delete(key),
  };
}

describe('authSessionStorage', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', mockStorage());
    clearAuthSession();
  });

  it('saves and loads session by uid', () => {
    saveAuthSession({ uid: 'abc', email: 'a@b.com', displayName: 'Test' });
    expect(loadAuthSession()).toEqual({
      uid: 'abc',
      email: 'a@b.com',
      displayName: 'Test',
    });
    expect(hasAuthSession()).toBe(true);
  });

  it('clears session', () => {
    saveAuthSession({ uid: 'abc' });
    clearAuthSession();
    expect(loadAuthSession()).toBeNull();
    expect(hasAuthSession()).toBe(false);
  });
});
