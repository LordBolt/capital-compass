import { CAT_COLORS, SAVINGS_BUCKET_HINT, SAVINGS_CATEGORY } from '../constants';
import { fmt } from '../utils';
import BudgetBucketRow from './BudgetBucketRow';

export default function SavingsBucketRow({
  savingsStats,
  totalSaved,
  currency,
  mask,
  onTap,
  compact = false,
}) {
  if (savingsStats) {
    const toGo = Math.max(savingsStats.remaining, 0);

    return (
      <BudgetBucketRow
        name={SAVINGS_CATEGORY}
        color={CAT_COLORS[SAVINGS_CATEGORY]}
        statusLabel={savingsStats.goalMet ? 'Goal met' : 'Still to save'}
        headline={
          savingsStats.goalMet
            ? `${currency}${mask(fmt(savingsStats.spent))}`
            : `${currency}${mask(fmt(toGo))}`
        }
        headlineTone={savingsStats.goalMet ? 'success' : 'default'}
        metaLine={`${currency}${mask(fmt(savingsStats.spent))} of ${currency}${mask(fmt(savingsStats.limit))}`}
        footnote={compact ? null : SAVINGS_BUCKET_HINT}
        percent={savingsStats.percent}
        onClick={onTap}
        showChevron={compact}
      />
    );
  }

  if (totalSaved > 0) {
    return (
      <BudgetBucketRow
        name={SAVINGS_CATEGORY}
        color={CAT_COLORS[SAVINGS_CATEGORY]}
        headline={`${currency}${mask(fmt(totalSaved))}`}
        headlineTone="success"
        metaLine="No monthly goal set"
        footnote={compact ? null : 'Add a Savings limit in month setup to track progress'}
        percent={100}
        onClick={onTap}
        showChevron={compact}
      />
    );
  }

  return null;
}
