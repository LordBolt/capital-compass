export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const MONTH_NAMES_UPPER = MONTH_NAMES.map((m) => m.toUpperCase());

/** Display order for spending categories. */
export const EXPENSE_CATEGORIES = ['Fixed', 'Survival', 'Lifestyle', 'Irregular'];

export const SAVINGS_CATEGORY = 'Savings';

/** Out / Refund entry picker (budget buckets + savings). */
export const OUTFLOW_CATEGORIES = [...EXPENSE_CATEGORIES, SAVINGS_CATEGORY];

export const INCOME_CATEGORIES = ['Salary', 'Gift', 'Refund', 'Other'];

/** Dot/badge colors — tuned to what each bucket means. */
export const CAT_COLORS = {
  Fixed: '#5b8def', // rent, bills, subscriptions
  Survival: '#34c759', // groceries, essentials
  Lifestyle: '#5ac8fa', // dining, shopping, fun
  Irregular: '#ff9f0a', // one-offs, repairs, surprises
  Savings: '#30b0c7', // money set aside
};

export const INCOME_COLORS = {
  Salary: '#0a84ff', // paycheck
  Gift: '#e879a8', // gifts received
  Refund: '#bf5af2', // returns and reimbursements
  Other: '#aeaeb2', // everything else
};

/** Month setup budget limits (same order as overview bars). */
export const BUDGET_CATEGORIES = EXPENSE_CATEGORIES;

export const PAYMENT_METHODS = ['UPI', 'Credit Card', 'Cash'];
export const DEFAULT_PAYMENT_METHOD = 'UPI';

/** How income was received (shown on In entries; no credit card). */
export const INCOME_RECEIPT_METHODS = ['UPI', 'Bank', 'Cash'];
export const DEFAULT_INCOME_RECEIPT_METHOD = 'UPI';

/** Default description when a category is picked (new entry). Confirm/edit as needed. */
export const OUTFLOW_CATEGORY_DESCRIPTIONS = {
  Fixed: 'Rent, bills, subscriptions',
  Survival: 'Groceries, essentials',
  Lifestyle: 'Dining, shopping, fun',
  Irregular: 'One-offs, repairs, surprises',
  Savings: 'Savings transfer',
};

export const REVERSAL_CATEGORY_DESCRIPTIONS = {
  Fixed: 'Refund – rent, bills',
  Survival: 'Refund – groceries, essentials',
  Lifestyle: 'Refund – dining, shopping',
  Irregular: 'Refund – one-off expense',
  Savings: 'Refund – savings',
};

export const INCOME_CATEGORY_DESCRIPTIONS = {
  Salary: 'Salary',
  Gift: 'Gift',
  Refund: 'Refund',
  Other: 'Other income',
};

const DESCRIPTION_POOLS_BY_TYPE = {
  expense: OUTFLOW_CATEGORY_DESCRIPTIONS,
  reversal: REVERSAL_CATEGORY_DESCRIPTIONS,
  income: INCOME_CATEGORY_DESCRIPTIONS,
};

/** Default description text for a category + entry type. */
export function getDefaultDescriptionForCategory(type, category) {
  return DESCRIPTION_POOLS_BY_TYPE[type]?.[category] ?? '';
}

/** True if desc matches any built-in default (used to avoid overwriting custom text). */
export function isKnownCategoryDescription(type, desc) {
  const trimmed = (desc ?? '').trim();
  if (!trimmed) return true;
  const pool = DESCRIPTION_POOLS_BY_TYPE[type];
  if (!pool) return false;
  return Object.values(pool).includes(trimmed);
}
