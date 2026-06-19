/** Firebase project id — used for dev proxy target in vite.config.js */
export const FIREBASE_PROJECT_ID = 'capital-compass-2790';

export const FIREBASE_AUTH_HOST = `${FIREBASE_PROJECT_ID}.firebaseapp.com`;

/**
 * Use the app origin as authDomain in production so OAuth helpers stay same-origin.
 * Required for signInWithRedirect on Safari 16.1+ and iOS installed PWAs.
 * @see https://firebase.google.com/docs/auth/web/redirect-best-practices
 */
export function resolveAuthDomain(configuredAuthDomain) {
  if (!configuredAuthDomain) return configuredAuthDomain;
  if (typeof window === 'undefined') return configuredAuthDomain;

  const { hostname } = window.location;
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return configuredAuthDomain;
  }

  return hostname;
}
