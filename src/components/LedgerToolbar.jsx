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
    <section className="space-y-3 mb-4">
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
          className="input-field w-full rounded-xl py-3.5 pl-10 pr-10 text-[15px] font-medium"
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

      {filterLabel && (
        <section className="flex items-center gap-2 flex-wrap">
          <span className="text-xs text-textMuted">
            Showing {filteredCount} of {totalCount}
          </span>
          <button
            type="button"
            onClick={onClearFilter}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-accent/15 text-accent border border-accent/30"
          >
            {filterLabel}
            <X size={14} aria-hidden />
            <span className="sr-only">Clear filter</span>
          </button>
        </section>
      )}
    </section>
  );
}
