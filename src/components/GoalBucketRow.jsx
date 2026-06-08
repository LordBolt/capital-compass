import { categoryColor } from '../constants';
import { fmt } from '../utils';
import BudgetBucketRow from './BudgetBucketRow';

export default function GoalBucketRow({
  category,
  bucketHint,
  goalStats,
  totalLogged,
  currency,
  mask,
  onTap,
  compact = false,
}) {
  if (goalStats) {
    const toGo = Math.max(goalStats.remaining, 0);

    return (
      <BudgetBucketRow
        name={category}
        color={categoryColor(category)}
        statusLabel={goalStats.goalMet ? 'Goal met' : 'Still to save'}
        headline={
          goalStats.goalMet
            ? `${currency}${mask(fmt(goalStats.spent))}`
            : `${currency}${mask(fmt(toGo))}`
        }
        headlineTone={goalStats.goalMet ? 'success' : 'default'}
        metaLine={`${currency}${mask(fmt(goalStats.spent))} of ${currency}${mask(fmt(goalStats.limit))}`}
        footnote={compact ? null : bucketHint}
        percent={goalStats.percent}
        onClick={onTap}
        showChevron={compact}
      />
    );
  }

  if (totalLogged > 0) {
    return (
      <BudgetBucketRow
        name={category}
        color={categoryColor(category)}
        headline={`${currency}${mask(fmt(totalLogged))}`}
        headlineTone="success"
        metaLine="No monthly goal set"
        footnote={compact ? null : `Add a ${category} limit in month setup to track progress`}
        percent={100}
        onClick={onTap}
        showChevron={compact}
      />
    );
  }

  return null;
}
