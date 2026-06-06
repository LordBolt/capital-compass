import { MoreVertical, RotateCcw } from 'lucide-react';
import { useState } from 'react';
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
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <section className="w-full">
      <header className="mb-3 flex items-start justify-between gap-3">
        <section className="px-1 min-w-0">
          <h2 className="money-row text-xl font-semibold text-textMain">Ledger</h2>
          <p className="money-caption text-textMuted mt-0.5">
            {monthLabel} · {totalCount} {totalCount === 1 ? 'entry' : 'entries'}
          </p>
        </section>
        {totalCount > 0 && onResetMonth && (
          <section className="relative shrink-0">
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              className="p-2.5 rounded-xl text-textMuted active:bg-fill"
              aria-label="Ledger options"
            >
              <MoreVertical size={20} />
            </button>
            {menuOpen && (
              <>
                <button
                  type="button"
                  className="fixed inset-0 z-10"
                  aria-label="Close menu"
                  onClick={() => setMenuOpen(false)}
                />
                <section className="absolute right-0 top-full mt-1 z-20 min-w-[12rem] surface-card py-1 shadow-lg">
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onResetMonth();
                    }}
                    className="w-full flex items-center gap-2 px-4 py-3 text-left text-sm font-medium text-danger active:bg-fill/40"
                  >
                    <RotateCcw size={16} />
                    Clear This Month
                  </button>
                </section>
              </>
            )}
          </section>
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
          <p className="money-row text-textMuted">
            {searchQuery || ledgerFilter ? 'No matching entries.' : 'No entries this month.'}
          </p>
          <p className="money-caption text-textSubtle mt-2">
            {searchQuery || ledgerFilter
              ? 'Clear search or filters to see all entries.'
              : 'Tap + to add one.'}
          </p>
          {(searchQuery || ledgerFilter) && (
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                onClearFilter();
              }}
              className="mt-4 money-row font-semibold text-accent"
            >
              Clear Filters
            </button>
          )}
        </article>
      ) : (
        <section className="space-y-6">
          {groupedLedger.map((group) => (
            <section key={group.title}>
              <p className="money-caption font-semibold text-textMain mb-2 px-1">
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
                      <section className="min-w-0 flex items-center gap-3">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: badgeColor }}
                          aria-hidden
                        />
                        <section className="min-w-0">
                          <p className="money-row truncate">{item.desc}</p>
                          <p className="money-caption text-textMuted mt-0.5">
                            {isPayment ? 'Card Payment' : item.category}
                            {item.method ? ` · ${item.method}` : ''}
                          </p>
                        </section>
                      </section>
                      <p
                        className={`money-row shrink-0 tabular-nums ${
                          isIncome
                            ? 'text-success'
                            : isPayment
                              ? 'text-textMuted'
                              : 'text-textMain'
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
