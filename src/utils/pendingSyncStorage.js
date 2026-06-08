import { hasAuthSession } from './authSessionStorage';

const storageKey = (uid) => `cc-pending-sync-${uid}`;

let readFirebaseCurrentUser = () => null;

/** Called once from firebase.js so offline sync can detect cached-only sessions. */
export function bindFirebaseAuth(getter) {
  readFirebaseCurrentUser = getter;
}

export function loadPendingOps(uid) {
  if (!uid) return [];
  try {
    const raw = localStorage.getItem(storageKey(uid));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function savePendingOps(uid, ops) {
  if (!uid) return;
  localStorage.setItem(storageKey(uid), JSON.stringify(ops));
}

export function appendPendingOp(uid, op) {
  const ops = loadPendingOps(uid);
  const withoutDup = ops.filter((o) => o.queueId !== op.queueId);
  withoutDup.push(op);
  savePendingOps(uid, withoutDup);
  return withoutDup;
}

export function removePendingOp(uid, queueId) {
  const ops = loadPendingOps(uid).filter((o) => o.queueId !== queueId);
  savePendingOps(uid, ops);
  return ops;
}

/** Apply queued writes on top of live Firestore data for display. */
export function mergePendingIntoExpenses(expenses, pendingOps) {
  const map = new Map((expenses ?? []).map((e) => [String(e.id), e]));
  for (const op of pendingOps) {
    if (op.collection !== 'expenses') continue;
    if (op.type === 'delete') {
      map.delete(String(op.docId));
    } else if (op.type === 'set') {
      map.set(String(op.docId), op.data);
    }
  }
  return Array.from(map.values());
}

export function mergePendingIntoConfigs(configs, pendingOps) {
  const next = { ...(configs ?? {}) };
  for (const op of pendingOps) {
    if (op.collection !== 'monthlyConfigs') continue;
    if (op.type === 'delete') {
      delete next[op.docId];
    } else if (op.type === 'set') {
      next[op.docId] = op.data;
    }
  }
  return next;
}

export const FIRESTORE_WRITE_TIMEOUT_MS = 5000;
export const INITIAL_LOAD_TIMEOUT_ONLINE_MS = 8000;
export const INITIAL_LOAD_TIMEOUT_OFFLINE_MS = 2500;
export const AUTH_LOAD_TIMEOUT_ONLINE_MS = 4000;
export const AUTH_LOAD_TIMEOUT_OFFLINE_MS = 4000;

/** True when Firestore writes should be queued instead of sent to the network. */
export function isOfflineForSync() {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return true;
  if (hasAuthSession() && !readFirebaseCurrentUser()) return true;
  return false;
}

export function getInitialLoadTimeoutMs() {
  return isOfflineForSync() ? INITIAL_LOAD_TIMEOUT_OFFLINE_MS : INITIAL_LOAD_TIMEOUT_ONLINE_MS;
}

export function getAuthLoadTimeoutMs() {
  return isOfflineForSync() ? AUTH_LOAD_TIMEOUT_OFFLINE_MS : AUTH_LOAD_TIMEOUT_ONLINE_MS;
}

export function shouldQueueWrite(err) {
  if (isOfflineForSync()) return true;
  const code = err?.code ?? '';
  if (code === 'unavailable' || code === 'network-request-failed') return true;
  const msg = String(err?.message ?? '').toLowerCase();
  return (
    msg.includes('network') ||
    msg.includes('offline') ||
    msg.includes('failed to fetch') ||
    msg.includes('timed out')
  );
}

/** Race a Firestore write; resolves when done or rejects when queue-worthy. */
export async function runFirestoreWrite(writeFn, timeoutMs = FIRESTORE_WRITE_TIMEOUT_MS) {
  if (isOfflineForSync()) {
    const err = new Error('offline');
    err.code = 'unavailable';
    throw err;
  }

  let timer;
  try {
    await Promise.race([
      writeFn(),
      new Promise((_, reject) => {
        timer = setTimeout(() => {
          const err = new Error('Write timed out');
          err.code = 'unavailable';
          reject(err);
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}
