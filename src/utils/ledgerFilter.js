import { normalizeEntryCategory } from '../constants';
import { groupLedgerByDate } from './financeMath';

/** @typedef {{ category?: string, method?: string, type?: string, creditCardOnly?: boolean }} LedgerFilter */

export function matchesLedgerFilter(expense, filter) {
  if (!filter) return true;
  if (filter.category && normalizeEntryCategory(expense.category) !== filter.category) {
    return false;
  }
  if (filter.method && expense.method !== filter.method) return false;
  if (filter.type && expense.type !== filter.type) return false;
  if (filter.creditCardOnly && expense.method !== 'Credit Card') return false;
  return true;
}

export function filterLedgerExpenses(expenses, searchQuery, filter) {
  const q = searchQuery.trim().toLowerCase();
  return expenses.filter((e) => {
    if (!matchesLedgerFilter(e, filter)) return false;
    if (!q) return true;
    const hay = `${e.desc ?? ''} ${e.category ?? ''} ${e.method ?? ''} ${e.type ?? ''}`.toLowerCase();
    return hay.includes(q);
  });
}

export function filterAndGroupLedger(expenses, searchQuery, filter) {
  const filtered = filterLedgerExpenses(expenses, searchQuery, filter);
  return groupLedgerByDate(filtered);
}

export function describeLedgerFilter(filter) {
  if (!filter) return null;
  const parts = [];
  if (filter.category) parts.push(filter.category);
  if (filter.method) parts.push(filter.method);
  if (filter.type) parts.push(filter.type === 'payment' ? 'Card Payment' : filter.type);
  if (filter.creditCardOnly) parts.push('Credit Card');
  return parts.length ? parts.join(' · ') : null;
}
