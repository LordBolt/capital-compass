import { useEffect, useState } from 'react';
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
} from 'firebase/auth';
import { auth, provider } from './firebase';
import { isStandaloneDisplay } from './utils/pwaDisplay';

export default function Auth() {
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState(null);
  const showPwaHint = isStandaloneDisplay();

  useEffect(() => {
    if (!auth) {
      setBusy(false);
      return;
    }

    let settled = false;
    let timeoutId = null;
    const finish = () => {
      if (!settled) {
        settled = true;
        setBusy(false);
      }
    };

    const unsub = onAuthStateChanged(auth, (user) => {
      if (user) finish();
    });

    getRedirectResult(auth)
      .catch((err) => {
        if (err.code !== 'auth/popup-closed-by-user') {
          console.error(err);
          setError('Sign-in failed. Please try again');
        }
      })
      .finally(() => {
        if (auth.currentUser) {
          finish();
        } else {
          timeoutId = window.setTimeout(finish, 400);
        }
      });

    return () => {
      settled = true;
      if (timeoutId != null) window.clearTimeout(timeoutId);
      unsub();
    };
  }, []);

  const handleLogin = async () => {
    if (!auth || !provider) {
      setError('Firebase is not configured');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      if (isStandaloneDisplay()) {
        await signInWithRedirect(auth, provider);
        return;
      }
      try {
        await signInWithPopup(auth, provider);
      } catch (popupErr) {
        if (
          popupErr.code === 'auth/popup-blocked' ||
          popupErr.code === 'auth/cancelled-popup-request'
        ) {
          await signInWithRedirect(auth, provider);
          return;
        }
        throw popupErr;
      }
    } catch (err) {
      console.error(err);
      setError('Could not sign in. Check your connection and try again');
      setBusy(false);
    }
  };

  return (
    <section className="min-h-screen bg-bgDeep flex flex-col items-center justify-center p-6">
      <article className="w-full max-w-sm surface-card p-8 flex flex-col items-center text-center">
        <img
          src="/icons/splash-512.png"
          alt=""
          width={160}
          height={160}
          className="w-40 h-40 object-contain mb-5"
          decoding="async"
        />

        <h1 className="text-2xl font-bold text-textMain mb-2">Capital Compass</h1>
        <p className="text-textMuted text-[15px] leading-relaxed mb-8">
          Monthly spending and budgets, synced to your account.
        </p>

        {showPwaHint && (
          <p className="mb-4 text-xs text-textMuted w-full leading-relaxed">
            Installed app? If sign-in loops, open this site in your phone browser, sign in there,
            then open the installed app again.
          </p>
        )}

        {error && (
          <p className="mb-4 text-sm text-danger w-full" role="alert">
            {error}
          </p>
        )}

        <button
          type="button"
          onClick={handleLogin}
          disabled={busy}
          className="btn-primary w-full py-3.5 text-[15px] disabled:opacity-50"
        >
          {busy ? 'Signing in…' : 'Continue with Google'}
        </button>
      </article>
    </section>
  );
}
