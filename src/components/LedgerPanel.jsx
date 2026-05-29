import { RotateCcw } from 'lucide-react';
import { CAT_COLORS, INCOME_COLORS } from '../constants';
import { fmt } from '../utils';
import LedgerToolbar from './LedgerToolbar';

export default function LedgerPanel({
  groupedLedger,
  entryCount,
  totalCount,
  currency,
  mask,
  onEdit,
  monthLabel,
  searchQuery,
  onSearchChange,
  ledgerFilter,
  onClearFilter,
  onResetMonth,
}) {
  return (
    <section className="w-full pb-28 md:pb-8">
      <header className="mb-2 flex items-start justify-between gap-3">
        <section>
          <h2 className="text-xl font-semibold text-textMain">Ledger</h2>
          <p className="text-sm text-textMuted mt-0.5">
            {monthLabel} · {entryCount} {entryCount === 1 ? 'entry' : 'entries'}
            {totalCount !== entryCount ? ` (of ${totalCount})` : ''}
          </p>
        </section>
        {totalCount > 0 && onResetMonth && (
          <button
            type="button"
            onClick={onResetMonth}
            className="shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-xl border border-glassBorder text-xs font-semibold text-danger active:bg-danger/10"
            aria-label={`Clear all ledger entries for ${monthLabel}`}
          >
            <RotateCcw size={14} aria-hidden />
            Reset
          </button>
        )}
      </header>

      <LedgerToolbar
        searchQuery={searchQuery}
        onSearchChange={onSearchChange}
        filter={ledgerFilter}
        onClearFilter={onClearFilter}
        filteredCount={entryCount}
        totalCount={totalCount}
      />

      {groupedLedger.length === 0 ? (
        <article className="surface-card p-14 text-center">
          <p className="text-textMuted text-sm">
            {searchQuery || ledgerFilter ? 'No matching entries.' : 'No entries this month.'}
          </p>
          <p className="text-xs text-textSubtle mt-2">
            {searchQuery || ledgerFilter
              ? 'Clear search or filters to see all entries.'
              : 'Tap + below to add one.'}
          </p>
          {(searchQuery || ledgerFilter) && (
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                onClearFilter();
              }}
              className="mt-4 text-sm font-semibold text-accent"
            >
              Clear filters
            </button>
          )}
        </article>
      ) : (
        <section className="space-y-5">
          {groupedLedger.map((group) => (
            <section key={group.title}>
              <p className="text-xs font-semibold text-textSubtle mb-2 px-1 uppercase tracking-wide">
                {group.title}
              </p>
              <section className="surface-grouped divide-y divide-[var(--color-border)]">
                {group.data.map((item) => {
                  const isPayment = item.type === 'payment';
                  const isIncome = item.type === 'income';
                  const badgeColor = isPayment
                    ? 'var(--color-success)'
                    : isIncome
                      ? INCOME_COLORS[item.category] || 'var(--color-success)'
                      : CAT_COLORS[item.category] || 'var(--color-accent)';

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onEdit(item)}
                      className="w-full text-left px-4 py-3.5 flex justify-between items-center gap-3 active:bg-fill/40 transition-colors"
                    >
                      <section className="min-w-0">
                        <p className="font-medium text-[15px] truncate">{item.desc}</p>
                        <section className="flex items-center gap-2 mt-1">
                          <span
                            className="text-[11px] font-medium px-2 py-0.5 rounded-md"
                            style={{
                              color: badgeColor,
                              backgroundColor: `${badgeColor}1a`,
                            }}
                          >
                            {isPayment ? 'Card Payment' : item.category}
                          </span>
                          {item.method && (
                            <span className="text-xs text-textMuted">{item.method}</span>
                          )}
                        </section>
                      </section>
                      <p
                        className={`money-display text-lg shrink-0 ${
                          isIncome ? 'text-success' : isPayment ? 'text-textMuted' : 'text-textMain'
                        }`}
                      >
                        {isIncome ? '+' : isPayment ? '−' : ''}
                        {currency}
                        {mask(fmt(item.amount))}
                      </p>
                    </button>
                  );
                })}
              </section>
            </section>
          ))}
        </section>
      )}
    </section>
  );
}
