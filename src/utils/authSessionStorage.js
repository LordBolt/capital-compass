const STORAGE_KEY = 'cc-auth-session';

/** Persist minimal user info so the app can open offline after a prior sign-in. */
export function saveAuthSession(user) {
  if (!user?.uid) return;
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        uid: user.uid,
        email: user.email ?? null,
        displayName: user.displayName ?? null,
      }),
    );
  } catch {
    // ignore quota errors
  }
}

export function loadAuthSession() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.uid) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearAuthSession() {
  localStorage.removeItem(STORAGE_KEY);
}

export function hasAuthSession() {
  return loadAuthSession() !== null;
}
