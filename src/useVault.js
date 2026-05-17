import { useState, useEffect } from 'react';
import { collection, doc, setDoc, deleteDoc, onSnapshot, writeBatch } from 'firebase/firestore';
import { db } from './firebase';
import { formatMonthKey } from './utils/monthKeys';

const BATCH_SIZE = 400;

export function useVault(user) {
  const [expenses, setExpenses] = useState([]);
  const [monthlyConfigs, setMonthlyConfigs] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [syncError, setSyncError] = useState(null);

  useEffect(() => {
    if (!user || !db) {
      setExpenses([]);
      setMonthlyConfigs({});
      setIsLoading(false);
      setSyncError(null);
      return;
    }

    setIsLoading(true);
    setSyncError(null);

    let expensesReady = false;
    let configsReady = false;

    const markReady = () => {
      if (expensesReady && configsReady) setIsLoading(false);
    };

    const expensesRef = collection(db, 'users', user.uid, 'expenses');
    const configsRef = collection(db, 'users', user.uid, 'monthlyConfigs');

    const unsubExpenses = onSnapshot(
      expensesRef,
      (snapshot) => {
        const exps = [];
        snapshot.forEach((d) => exps.push(d.data()));
        setExpenses(exps);
        if (!expensesReady) {
          expensesReady = true;
          markReady();
        }
        setSyncError(null);
      },
      (err) => {
        console.error(err);
        setSyncError(err.message);
        if (!expensesReady) {
          expensesReady = true;
          markReady();
        }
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
        if (!configsReady) {
          configsReady = true;
          markReady();
        }
      },
      (err) => {
        console.error(err);
        setSyncError((prev) => prev || err.message);
        if (!configsReady) {
          configsReady = true;
          markReady();
        }
      },
    );

    return () => {
      unsubExpenses();
      unsubConfigs();
    };
  }, [user]);

  const logTransaction = async (expense) => {
    if (!user || !db) throw new Error('Not signed in');
    await setDoc(doc(db, 'users', user.uid, 'expenses', String(expense.id)), expense);
  };

  const updateTransaction = async (id, updatedExpense) => {
    if (!user || !db) throw new Error('Not signed in');
    await setDoc(doc(db, 'users', user.uid, 'expenses', String(id)), updatedExpense, {
      merge: true,
    });
  };

  const deleteTransaction = async (id) => {
    if (!user || !db) throw new Error('Not signed in');
    await deleteDoc(doc(db, 'users', user.uid, 'expenses', String(id)));
  };

  const saveMonthlyConfig = async (monthKey, configData) => {
    if (!user || !db) throw new Error('Not signed in');
    await setDoc(doc(db, 'users', user.uid, 'monthlyConfigs', monthKey), configData);
  };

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
          batch.set(doc(db, 'users', user.uid, 'expenses', String(exp.id)), exp);
        }
        await batch.commit();
        done += chunk.length;
        onProgress?.({ done, total });
      }

      for (let i = 0; i < configEntries.length; i += BATCH_SIZE) {
        const batch = writeBatch(db);
        const chunk = configEntries.slice(i, i + BATCH_SIZE);
        for (const [key, config] of chunk) {
          let normalized = key;
          const m = key.match(/^(\d{4})-(\d{1,2})$/);
          if (m) {
            const y = Number(m[1]);
            const p = Number(m[2]);
            if (p <= 11 && key.length < 7) normalized = formatMonthKey(y, p);
            else if (p >= 1 && p <= 12) normalized = formatMonthKey(y, p - 1);
          }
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
    expenses,
    monthlyConfigs,
    logTransaction,
    updateTransaction,
    deleteTransaction,
    saveMonthlyConfig,
    migrateData,
    currency: '₹',
    isLoading,
    syncError,
  };
}
