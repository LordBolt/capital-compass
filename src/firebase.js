import { initializeApp } from 'firebase/app';
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore';
import {
  getAuth,
  initializeAuth,
  indexedDBLocalPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  browserPopupRedirectResolver,
  GoogleAuthProvider,
} from 'firebase/auth';
import { bindFirebaseAuth } from './utils/pendingSyncStorage';
import { resolveAuthDomain } from './utils/authDomain';

function readFirebaseEnv() {
  const configuredAuthDomain = import.meta.env.VITE_FIREBASE_AUTH_DOMAIN;
  const config = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: resolveAuthDomain(configuredAuthDomain),
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
  };

  const missing = Object.entries(config)
    .filter(([, value]) => !value)
    .map(([key]) => key);

  return { config, missing };
}

const { config: firebaseConfig, missing: missingFirebaseEnv } = readFirebaseEnv();

export const isFirebaseConfigured = missingFirebaseEnv.length === 0;
const ENV_KEYS = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_STORAGE_BUCKET',
  'VITE_FIREBASE_MESSAGING_SENDER_ID',
  'VITE_FIREBASE_APP_ID',
];

export const firebaseSetupError = isFirebaseConfigured
  ? null
  : `Set ${ENV_KEYS.join(', ')} in .env (see .env.example).`;

let db = null;
let auth = null;
let provider = null;

if (isFirebaseConfigured) {
  const firebaseApp = initializeApp(firebaseConfig);
  try {
    db = initializeFirestore(firebaseApp, {
      localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager(),
      }),
    });
  } catch (err) {
    if (err.code === 'failed-precondition') {
      db = getFirestore(firebaseApp);
    } else {
      throw err;
    }
  }
  try {
    auth = initializeAuth(firebaseApp, {
      persistence: [
        indexedDBLocalPersistence,
        browserLocalPersistence,
        browserSessionPersistence,
      ],
      popupRedirectResolver: browserPopupRedirectResolver,
    });
  } catch (err) {
    if (err.code === 'auth/already-initialized') {
      auth = getAuth(firebaseApp);
    } else {
      throw err;
    }
  }
  provider = new GoogleAuthProvider();
}

if (auth) {
  bindFirebaseAuth(() => auth.currentUser);
}

export { db, auth, provider };
