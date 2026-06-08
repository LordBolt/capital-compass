import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  writeBatch,
  getDocsFromCache,
} from 'firebase/firestore';
import { db } from './firebase';
import {
  matchesMonthYear,
  monthlyConfigDocIdsToDelete,
  normalizeImportMonthKey,
  syncExpenseMonthFields,
} from './utils/monthKeys';
import {
  appendPendingOp,
  loadPendingOps,
  mergePendingIntoConfigs,
  mergePendingIntoExpenses,
  removePendingOp,
  shouldQueueWrite,
  runFirestoreWrite,
  isOfflineForSync,
  getInitialLoadTimeoutMs,
} from './utils/pendingSyncStorage';

const BATCH_SIZE = 400;

function newQueueId() {
  return `q-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function useVault(user) {
  const [expenses, setExpenses] = useState([]);
  const [monthlyConfigs, setMonthlyConfigs] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [syncError, setSyncError] = useState(null);
  const [pendingOps, setPendingOps] = useState([]);
  const [isSyncingPending, setIsSyncingPending] = useState(false);
  const [lastSyncAt, setLastSyncAt] = useState(null);

  const uid = user?.uid;

  const markSynced = useCallback(() => {
    setLastSyncAt(Date.now());
  }, []);

  useEffect(() => {
    if (!uid) {
      setPendingOps([]);
      return;
    }
    setPendingOps(loadPendingOps(uid));
  }, [uid]);

  useEffect(() => {
    if (!uid || !db) {
      setExpenses([]);
      setMonthlyConfigs({});
      setIsLoading(false);
      setSyncError(null);
      return;
    }

    setIsLoading(true);
    setSyncError(null);

    let cancelled = false;
    let expensesReady = false;
    let configsReady = false;

    const markReady = () => {
      if (expensesReady && configsReady) setIsLoading(false);
    };

    const markExpensesReady = () => {
      if (expensesReady) return;
      expensesReady = true;
      markReady();
    };

    const markConfigsReady = () => {
      if (configsReady) return;
      configsReady = true;
      markReady();
    };

    const timeoutId = setTimeout(() => {
      if (expensesReady && configsReady) return;
      markExpensesReady();
      markConfigsReady();
    }, getInitialLoadTimeoutMs());

    const expensesRef = collection(db, 'users', uid, 'expenses');
    const configsRef = collection(db, 'users', uid, 'monthlyConfigs');

    if (isOfflineForSync()) {
      Promise.all([
        getDocsFromCache(expensesRef).catch(() => null),
        getDocsFromCache(configsRef).catch(() => null),
      ]).then(([expSnap, cfgSnap]) => {
        if (cancelled) return;
        if (expSnap) {
          const exps = [];
          expSnap.forEach((d) => exps.push(d.data()));
          setExpenses(exps);
          markExpensesReady();
        }
        if (cfgSnap) {
          const configs = {};
          cfgSnap.forEach((d) => {
            configs[d.id] = d.data();
          });
          setMonthlyConfigs(configs);
          markConfigsReady();
        }
      });
    }

    const unsubExpenses = onSnapshot(
      expensesRef,
      (snapshot) => {
        const exps = [];
        snapshot.forEach((d) => exps.push(d.data()));
        setExpenses(exps);
        markSynced();
        markExpensesReady();
        setSyncError(null);
      },
      (err) => {
        console.error(err);
        setSyncError(err.message);
        markExpensesReady();
      },
    );

    const unsubConfigs = onSnapshot(
      configsRef,
      (snapshot) => {
        const configs = {};
        snapshot.forEach((d) => {
          configs[d.id] = d.data();
        });
        setMonthlyConfigs(configs);
        markSynced();
        markConfigsReady();
      },
      (err) => {
        console.error(err);
        setSyncError((prev) => prev || err.message);
        markConfigsReady();
      },
    );

    return () => {
      cancelled = true;
      clearTimeout(timeoutId);
      unsubExpenses();
      unsubConfigs();
    };
  }, [uid, markSynced]);

  const queueWrite = useCallback(
    (op) => {
      if (!uid) return;
      const next = appendPendingOp(uid, { ...op, queueId: newQueueId(), createdAt: Date.now() });
      setPendingOps(next);
    },
    [uid],
  );

  const writeSet = useCallback(
    async (collectionName, docId, data, merge = false) => {
      if (!user || !db) throw new Error('Not signed in');
      const ref = doc(db, 'users', user.uid, collectionName, String(docId));
      const queuePayload = {
        type: 'set',
        collection: collectionName,
        docId: String(docId),
        data,
        merge,
      };
      try {
        await runFirestoreWrite(() =>
          merge ? setDoc(ref, data, { merge: true }) : setDoc(ref, data),
        );
        return { queued: false };
      } catch (err) {
        if (shouldQueueWrite(err)) {
          queueWrite(queuePayload);
          return { queued: true };
        }
        throw err;
      }
    },
    [user, queueWrite],
  );

  const writeDelete = useCallback(
    async (collectionName, docId) => {
      if (!user || !db) throw new Error('Not signed in');
      const ref = doc(db, 'users', user.uid, collectionName, String(docId));
      const queuePayload = {
        type: 'delete',
        collection: collectionName,
        docId: String(docId),
      };
      try {
        await runFirestoreWrite(() => deleteDoc(ref));
        return { queued: false };
      } catch (err) {
        if (shouldQueueWrite(err)) {
          queueWrite(queuePayload);
          return { queued: true };
        }
        throw err;
      }
    },
    [user, queueWrite],
  );

  const mergedExpenses = useMemo(
    () => mergePendingIntoExpenses(expenses, pendingOps),
    [expenses, pendingOps],
  );

  const mergedMonthlyConfigs = useMemo(
    () => mergePendingIntoConfigs(monthlyConfigs, pendingOps),
    [monthlyConfigs, pendingOps],
  );

  const logTransaction = useCallback(
    async (expense) =>
      writeSet('expenses', expense.id, syncExpenseMonthFields(expense), false),
    [writeSet],
  );

  const updateTransaction = useCallback(
    async (id, updatedExpense) =>
      writeSet('expenses', id, syncExpenseMonthFields(updatedExpense), true),
    [writeSet],
  );

  const deleteTransaction = useCallback(
    async (id) => writeDelete('expenses', id),
    [writeDelete],
  );

  const saveMonthlyConfig = useCallback(
    async (monthKey, configData) => writeSet('monthlyConfigs', monthKey, configData, false),
    [writeSet],
  );

  const deleteMonthlyConfig = useCallback(
    async (monthKey) => writeDelete('monthlyConfigs', monthKey),
    [writeDelete],
  );

  const clearMonthlyConfig = useCallback(
    async (year, monthIndex) => {
      const ids = monthlyConfigDocIdsToDelete(mergedMonthlyConfigs, year, monthIndex);
      let deleted = 0;
      for (const docId of ids) {
        if (!mergedMonthlyConfigs[docId]) continue;
        await deleteMonthlyConfig(docId);
        deleted += 1;
      }
      return { deleted };
    },
    [mergedMonthlyConfigs, deleteMonthlyConfig],
  );

  const clearMonthTransactions = useCallback(
    async (monthIndex, year) => {
      const toDelete = mergedExpenses.filter((e) => matchesMonthYear(e, monthIndex, year));
      let deleted = 0;
      for (const expense of toDelete) {
        await deleteTransaction(expense.id);
        deleted += 1;
      }
      return { deleted };
    },
    [mergedExpenses, deleteTransaction],
  );

  const retryPendingSync = useCallback(async () => {
    if (!uid || !user || !db || pendingOps.length === 0) return { synced: 0, failed: 0 };

    setIsSyncingPending(true);
    let synced = 0;
    let failed = 0;

    for (const op of [...pendingOps]) {
      try {
        const ref = doc(db, 'users', user.uid, op.collection, op.docId);
        if (op.type === 'delete') {
          await deleteDoc(ref);
        } else if (op.merge) {
          await setDoc(ref, op.data, { merge: true });
        } else {
          await setDoc(ref, op.data);
        }
        removePendingOp(uid, op.queueId);
        synced += 1;
      } catch (err) {
        console.error('Pending sync failed:', err);
        failed += 1;
        if (shouldQueueWrite(err)) break;
      }
    }

    setPendingOps(loadPendingOps(uid));
    setIsSyncingPending(false);
    if (synced > 0) markSynced();
    return { synced, failed };
  }, [uid, user, pendingOps, markSynced]);

  useEffect(() => {
    if (!uid || pendingOps.length === 0) return undefined;

    const onOnline = () => {
      retryPendingSync();
    };

    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [uid, pendingOps.length, retryPendingSync]);

  const migrateData = async (jsonData, onProgress) => {
    if (!user || !db) return { ok: false, error: 'Not signed in' };

    try {
      const expenseList = jsonData.expenses ?? [];
      const configEntries = jsonData.monthlyConfigs
        ? Object.entries(jsonData.monthlyConfigs)
        : [];
      const total = expenseList.length + configEntries.length;
      let done = 0;

      for (let i = 0; i < expenseList.length; i += BATCH_SIZE) {
        const batch = writeBatch(db);
        const chunk = expenseList.slice(i, i + BATCH_SIZE);
        for (const exp of chunk) {
          batch.set(
            doc(db, 'users', user.uid, 'expenses', String(exp.id)),
            syncExpenseMonthFields(exp),
          );
        }
        await batch.commit();
        done += chunk.length;
        onProgress?.({ done, total });
      }

      for (let i = 0; i < configEntries.length; i += BATCH_SIZE) {
        const batch = writeBatch(db);
        const chunk = configEntries.slice(i, i + BATCH_SIZE);
        for (const [key, config] of chunk) {
          const normalized = normalizeImportMonthKey(key);
          batch.set(doc(db, 'users', user.uid, 'monthlyConfigs', normalized), config);
        }
        await batch.commit();
        done += chunk.length;
        onProgress?.({ done, total });
      }

      return { ok: true, imported: total };
    } catch (err) {
      console.error('Migration Error:', err);
      return { ok: false, error: err.message };
    }
  };

  return {
    expenses: mergedExpenses,
    monthlyConfigs: mergedMonthlyConfigs,
    logTransaction,
    updateTransaction,
    deleteTransaction,
    saveMonthlyConfig,
    clearMonthlyConfig,
    clearMonthTransactions,
    migrateData,
    currency: '₹',
    isLoading,
    syncError,
    pendingCount: pendingOps.length,
    retryPendingSync,
    isSyncingPending,
    lastSyncAt,
  };
}
