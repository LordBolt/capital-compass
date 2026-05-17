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
  Fixed: '#8e8e93', // rent, bills, subscriptions
  Survival: '#34c759', // groceries, essentials
  Lifestyle: '#ff6482', // dining, shopping, fun
  Irregular: '#ff9500', // one-offs, repairs, surprises
  Savings: '#32ade6', // money set aside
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
