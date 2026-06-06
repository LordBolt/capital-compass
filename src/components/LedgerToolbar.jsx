import { Search, X } from 'lucide-react';
import { describeLedgerFilter } from '../utils/ledgerFilter';

export default function LedgerToolbar({
  searchQuery,
  onSearchChange,
  filter,
  onClearFilter,
  filteredCount,
  totalCount,
}) {
  const filterLabel = describeLedgerFilter(filter);

  return (
    <section className="space-y-2 mb-4">
      <section className="relative">
        <Search
          size={18}
          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-textMuted pointer-events-none"
        />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search description or category…"
          className="input-field w-full rounded-xl py-3.5 pl-10 pr-10 money-row"
          aria-label="Search ledger"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-textMuted"
            aria-label="Clear search"
          >
            <X size={16} />
          </button>
        )}
      </section>

      {(filterLabel || filteredCount !== totalCount) && (
        <section className="flex items-center gap-2 flex-wrap">
          {filterLabel && (
            <button
              type="button"
              onClick={onClearFilter}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full money-caption font-semibold bg-fill text-textMain"
            >
              {filterLabel}
              <X size={14} aria-hidden />
            </button>
          )}
          <span className="money-caption text-textMuted">
            {filteredCount} of {totalCount}
          </span>
        </section>
      )}
    </section>
  );
}
