const storageKey = (uid) => `cc-pending-sync-${uid}`;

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

export function clearPendingOps(uid) {
  if (!uid) return;
  localStorage.removeItem(storageKey(uid));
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

export function shouldQueueWrite(err) {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return true;
  const code = err?.code ?? '';
  if (code === 'unavailable' || code === 'network-request-failed') return true;
  const msg = String(err?.message ?? '').toLowerCase();
  return msg.includes('network') || msg.includes('offline') || msg.includes('failed to fetch');
}
