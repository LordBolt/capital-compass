import { describe, expect, it } from 'vitest';
import { resolveAuthDomain } from './authDomain';

describe('resolveAuthDomain', () => {
  it('returns configured domain when window is unavailable', () => {
    expect(resolveAuthDomain('project.firebaseapp.com')).toBe('project.firebaseapp.com');
  });

  it('uses app hostname in production', () => {
    const original = globalThis.window;
    globalThis.window = { location: { hostname: 'capital-compass.vercel.app' } };
    expect(resolveAuthDomain('project.firebaseapp.com')).toBe('capital-compass.vercel.app');
    globalThis.window = original;
  });

  it('keeps configured domain on localhost', () => {
    const original = globalThis.window;
    globalThis.window = { location: { hostname: 'localhost' } };
    expect(resolveAuthDomain('project.firebaseapp.com')).toBe('project.firebaseapp.com');
    globalThis.window = original;
  });
});
