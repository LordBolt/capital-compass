export const THEME_STORAGE_KEY = 'cc-theme';

export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const MONTH_NAMES_UPPER = MONTH_NAMES.map((m) => m.toUpperCase());

/** Display order for spending categories. */
export const EXPENSE_CATEGORIES = ['Fixed', 'Survival', 'Lifestyle', 'Irregular'];

export const SAVINGS_BUCKET_HINT = 'Mutual funds, SIPs, and investments';

/** Shown when a write is queued while offline. */
export const OFFLINE_SAVED_MSG = 'Saved offline. Will sync when you are back online.';

export const SAVINGS_CATEGORY = 'Savings';

/** Out / Refund entry picker (budget buckets + savings). */
export const OUTFLOW_CATEGORIES = [...EXPENSE_CATEGORIES, SAVINGS_CATEGORY];

export const INCOME_CATEGORIES = ['Salary', 'Gift', 'Refund', 'Other'];

/** Bucket colors — chosen for meaning, not hue proximity. */
export const CAT_COLORS = {
  Fixed: '#5284d4', // steady blue — rent, bills, subscriptions
  Survival: '#22c55e', // green — groceries, essentials
  Lifestyle: '#d946ef', // fuchsia — dining, shopping, fun
  Irregular: '#f97316', // orange — repairs, gifts, surprises
  Savings: '#6366f1', // indigo — investments and transfers
};

export const INCOME_COLORS = {
  Salary: '#0a84ff', // paycheck
  Gift: '#e879a8', // gifts received
  Refund: '#a855f7', // returns and reimbursements
  Other: '#94a3b8', // everything else
};

export const PAYMENT_METHODS = ['UPI', 'Credit Card', 'Cash'];
export const DEFAULT_PAYMENT_METHOD = 'UPI';

/** How income was received (shown on In entries; no credit card). */
export const INCOME_RECEIPT_METHODS = ['UPI', 'Bank', 'Cash'];
export const DEFAULT_INCOME_RECEIPT_METHOD = 'UPI';

/** Description field placeholders when a category is selected (new entry). */
export const OUTFLOW_CATEGORY_DESCRIPTIONS = {
  Fixed: 'Rent, utilities, or subscriptions',
  Survival: 'Groceries or essentials',
  Lifestyle: 'Dining, shopping, or entertainment',
  Irregular: 'Repairs, gifts, or one-off costs',
  Savings: 'SIP, mutual fund, or transfer',
};

export const REVERSAL_CATEGORY_DESCRIPTIONS = {
  Fixed: 'Refund on rent or bills',
  Survival: 'Refund on groceries',
  Lifestyle: 'Return or cashback',
  Irregular: 'Refund on a one-off purchase',
  Savings: 'Withdrawal or redemption',
};

export const INCOME_CATEGORY_DESCRIPTIONS = {
  Salary: 'Monthly salary',
  Gift: 'Gift or bonus received',
  Refund: 'Merchant refund received',
  Other: 'Side income or interest',
};

/** Generic description placeholders before a category is picked. */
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

/** Default description text for a category + entry type. */
export function getDefaultDescriptionForCategory(type, category) {
  return DESCRIPTION_POOLS_BY_TYPE[type]?.[category] ?? '';
}

