import { ALL_BUDGET_CATEGORIES } from '../constants';
import { cleanNum } from '../utils';

const LEGACY_BUDGET_KEYS = ['Irregular', 'Savings'];

/** New bucket fields only — legacy limits stay in Firestore but show as empty (0) in UI. */
export function budgetsForDisplay(rawBudgets) {
  const budgets = rawBudgets || {};
  const resolved = {};

  for (const cat of ALL_BUDGET_CATEGORIES) {
    resolved[cat] = budgets[cat] ?? '';
  }

  // Legacy month-setup keys still in Firestore map to the renamed buckets.
  if (!cleanNum(resolved.Buffer) && budgets.Irregular) {
    resolved.Buffer = budgets.Irregular;
  }
  if (!cleanNum(resolved.Wealth) && budgets.Savings) {
    resolved.Wealth = budgets.Savings;
  }

  return resolved;
}

/** True when any budget limit exists, including legacy keys not shown in the form. */
export function hasStoredBudgetLimits(rawBudgets) {
  const budgets = rawBudgets || {};
  if (ALL_BUDGET_CATEGORIES.some((cat) => cleanNum(budgets[cat]) > 0)) return true;
  return LEGACY_BUDGET_KEYS.some((key) => cleanNum(budgets[key]) > 0);
}
