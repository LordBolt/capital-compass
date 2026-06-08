export const THEME_STORAGE_KEY = 'cc-theme';

export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const MONTH_NAMES_UPPER = MONTH_NAMES.map((m) => m.toUpperCase());

/** Display order for spending categories. */
export const EXPENSE_CATEGORIES = ['Fixed', 'Survival', 'Lifestyle', 'Buffer'];

export const SHIELD_CATEGORY = 'Shield';
export const WEALTH_CATEGORY = 'Wealth';

/** Goal buckets — tracked separately from spending limits. */
export const GOAL_CATEGORIES = [SHIELD_CATEGORY, WEALTH_CATEGORY];

export const ALL_BUDGET_CATEGORIES = [...EXPENSE_CATEGORIES, ...GOAL_CATEGORIES];

export const SHIELD_BUCKET_HINT = 'Emergency fund and rainy-day savings';
export const WEALTH_BUCKET_HINT = 'SIP, stocks, and long-term investments';

/** Shown when a write is queued while offline. */
export const OFFLINE_SAVED_MSG = 'Saved offline. Will sync when you are back online.';

export const INCOME_CATEGORIES = ['Salary', 'Gift', 'Refund', 'Other'];

/** Bucket colors — spaced by hue so adjacent buckets stay distinguishable. */
export const CAT_COLORS = {
  Fixed: '#5284d4',
  Survival: '#22c55e',
  Lifestyle: '#ec4899',
  Buffer: '#f97316',
  Shield: '#ca9a04',
  Wealth: '#4338ca',
};

/** Colors for pre–June 2026 category labels still shown in the ledger. */
export const LEGACY_CATEGORY_COLORS = {
  Irregular: '#f97316',
  Savings: '#4338ca',
};

export function categoryColor(category) {
  return CAT_COLORS[category] || LEGACY_CATEGORY_COLORS[category] || 'var(--color-accent)';
}

export const INCOME_COLORS = {
  Salary: '#0a84ff',
  Gift: '#e879a8',
  Refund: '#7c3aed',
  Other: '#94a3b8',
};

export const PAYMENT_METHODS = ['UPI', 'Credit Card', 'Cash'];
export const DEFAULT_PAYMENT_METHOD = 'UPI';

export const INCOME_RECEIPT_METHODS = ['UPI', 'Bank', 'Cash'];
export const DEFAULT_INCOME_RECEIPT_METHOD = 'UPI';

export const OUTFLOW_CATEGORY_DESCRIPTIONS = {
  Fixed: 'Rent, utilities, or subscriptions',
  Survival: 'Groceries or essentials',
  Lifestyle: 'Dining, shopping, or entertainment',
  Buffer: 'Unexpected or irregular spending',
  Shield: 'Safety net contribution',
  Wealth: 'Investment or SIP contribution',
};

export const REVERSAL_CATEGORY_DESCRIPTIONS = {
  Fixed: 'Refund on rent or bills',
  Survival: 'Refund on groceries',
  Lifestyle: 'Return or cashback',
  Buffer: 'Refund on unexpected spending',
  Shield: 'Safety net withdrawal',
  Wealth: 'Withdrawal or redemption',
};

export const INCOME_CATEGORY_DESCRIPTIONS = {
  Salary: 'Monthly salary',
  Gift: 'Gift or bonus received',
  Refund: 'Merchant refund received',
  Other: 'Side income or interest',
};

export const ENTRY_TYPE_DESCRIPTION_HINTS = {
  expense: 'What did you spend on?',
  income: 'Where did this come from?',
  reversal: 'What was refunded?',
};

const DESCRIPTION_POOLS_BY_TYPE = {
  expense: OUTFLOW_CATEGORY_DESCRIPTIONS,
  reversal: REVERSAL_CATEGORY_DESCRIPTIONS,
  income: INCOME_CATEGORY_DESCRIPTIONS,
};

export function getDefaultDescriptionForCategory(type, category) {
  return DESCRIPTION_POOLS_BY_TYPE[type]?.[category] ?? '';
}

/** Map old entry template / picker names to current buckets (new writes only). */
export const LEGACY_ENTRY_CATEGORY_ALIASES = {
  Irregular: 'Buffer',
  Savings: 'Wealth',
};

export function normalizeEntryCategory(category) {
  if (!category) return category;
  return LEGACY_ENTRY_CATEGORY_ALIASES[category] ?? category;
}
