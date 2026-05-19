import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, TrendingDown, TrendingUp } from 'lucide-react';
import { MONTH_NAMES } from '../constants';
import { fmt } from '../utils';
import { calcYearMonthSummaries, calcMonthOverMonthCross } from '../utils/yearStats';
import { useRegisterBackClose } from '../context/BackStackContext';
import ModalShell from './ui/ModalShell';

function barColor(net, maxAbs) {
  if (net === 0 || maxAbs === 0) return 'var(--color-fill)';
  const intensity = Math.min(1, Math.abs(net) / maxAbs);
  if (net > 0) return `color-mix(in srgb, var(--color-success) ${40 + intensity * 60}%, var(--color-fill))`;
  return `color-mix(in srgb, var(--color-danger) ${40 + intensity * 60}%, var(--color-fill))`;
}

export default function YearInsightsModal({
  isOpen,
  onClose,
  vault,
  selectedMonth,
  selectedYear,
  onSelectMonth,
  mask,
}) {
  const [viewYear, setViewYear] = useState(selectedYear);

  useRegisterBackClose(isOpen, onClose);

  const monthSummaries = useMemo(
    () => calcYearMonthSummaries(vault.expenses, vault.monthlyConfigs, viewYear),
    [vault.expenses, vault.monthlyConfigs, viewYear],
  );

  const maxAbs = useMemo(
    () => Math.max(1, ...monthSummaries.map((m) => Math.abs(m.netSavings))),
    [monthSummaries],
  );

  const mom = useMemo(
    () => calcMonthOverMonthCross(vault.expenses, vault.monthlyConfigs, selectedMonth, selectedYear),
    [vault.expenses, vault.monthlyConfigs, selectedMonth, selectedYear],
  );

  if (!isOpen) return null;

  const yearTotal = monthSummaries.reduce((s, m) => s + m.netSavings, 0);
  const yearSpent = monthSummaries.reduce((s, m) => s + m.totalSpent, 0);

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Year at a glance"
      subtitle="Net savings by month · tap a month to open it"
      size="lg"
    >
      <section className="p-5 md:p-6 space-y-6 max-h-[78vh] overflow-y-auto">
        <section className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setViewYear((y) => y - 1)}
            className="w-9 h-9 flex items-center justify-center rounded-full text-textMuted active:bg-fill"
            aria-label="Previous year"
          >
            <ChevronLeft size={22} />
          </button>
          <p className="text-lg font-bold text-textMain tabular-nums">{viewYear}</p>
          <button
            type="button"
            onClick={() => setViewYear((y) => y + 1)}
            className="w-9 h-9 flex items-center justify-center rounded-full text-textMuted active:bg-fill"
            aria-label="Next year"
          >
            <ChevronRight size={22} />
          </button>
        </section>

        <section className="grid grid-cols-2 gap-3">
          <article className="surface-card p-4">
            <p className="text-[11px] font-bold text-textMuted uppercase tracking-wide">Year net</p>
            <p
              className={`money-display text-xl font-semibold mt-1 ${
                yearTotal >= 0 ? 'text-success' : 'text-danger'
              }`}
            >
              {vault.currency}
              {mask(fmt(yearTotal))}
            </p>
          </article>
          <article className="surface-card p-4">
            <p className="text-[11px] font-bold text-textMuted uppercase tracking-wide">Year spent</p>
            <p className="money-display text-xl font-semibold mt-1 text-textMain">
              {vault.currency}
              {mask(fmt(yearSpent))}
            </p>
          </article>
        </section>

        {viewYear === selectedYear && (
          <article className="surface-card p-4 border border-glassBorder">
            <p className="text-[11px] font-bold text-textMuted uppercase tracking-wide mb-2">
              {MONTH_NAMES[selectedMonth]} vs {MONTH_NAMES[mom.prevMonth]}
              {mom.prevYear !== selectedYear ? ` ${mom.prevYear}` : ''}
            </p>
            <section className="flex items-end justify-between gap-4">
              <section>
                <p className="text-xs text-textMuted">This month</p>
                <p
                  className={`money-display text-lg font-semibold ${
                    mom.cur.netSavings >= 0 ? 'text-success' : 'text-danger'
                  }`}
                >
                  {vault.currency}
                  {mask(fmt(mom.cur.netSavings))}
                </p>
              </section>
              <section className="text-right">
                <p className="text-xs text-textMuted">Change</p>
                <p
                  className={`flex items-center justify-end gap-1 text-sm font-bold ${
                    mom.delta >= 0 ? 'text-success' : 'text-danger'
                  }`}
                >
                  {mom.delta >= 0 ? (
                    <TrendingUp size={16} aria-hidden />
                  ) : (
                    <TrendingDown size={16} aria-hidden />
                  )}
                  {mom.delta >= 0 ? '+' : ''}
                  {vault.currency}
                  {mask(fmt(mom.delta))}
                  {mom.pct != null && (
                    <span className="text-xs font-medium text-textMuted ml-1">
                      ({mom.pct >= 0 ? '+' : ''}
                      {mom.pct.toFixed(0)}%)
                    </span>
                  )}
                </p>
              </section>
            </section>
          </article>
        )}

        <section className="grid grid-cols-3 sm:grid-cols-4 gap-2">
          {monthSummaries.map((m) => {
            const isSelected =
              viewYear === selectedYear && m.monthIndex === selectedMonth;
            const heightPct = m.hasData
              ? Math.max(8, (Math.abs(m.netSavings) / maxAbs) * 100)
              : 4;

            return (
              <button
                key={m.monthIndex}
                type="button"
                onClick={() => {
                  onSelectMonth(m.monthIndex, viewYear);
                  onClose();
                }}
                className={`surface-card p-3 text-left transition-all active:scale-[0.98] ${
                  isSelected ? 'ring-2 ring-accent' : ''
                } ${!m.hasData ? 'opacity-50' : ''}`}
              >
                <p className="text-[11px] font-bold text-textMuted truncate">
                  {MONTH_NAMES[m.monthIndex].slice(0, 3)}
                </p>
                <span
                  className="mt-2 mb-2 mx-auto block w-full max-w-[2.5rem] rounded-md"
                  style={{
                    height: `${heightPct}px`,
                    minHeight: '4px',
                    backgroundColor: barColor(m.netSavings, maxAbs),
                  }}
                  aria-hidden
                />
                <p
                  className={`money-display text-xs font-semibold truncate ${
                    m.netSavings > 0
                      ? 'text-success'
                      : m.netSavings < 0
                        ? 'text-danger'
                        : 'text-textMuted'
                  }`}
                >
                  {m.hasData ? (
                    <>
                      {vault.currency}
                      {mask(fmt(m.netSavings))}
                    </>
                  ) : (
                    '—'
                  )}
                </p>
              </button>
            );
          })}
        </section>
      </section>
    </ModalShell>
  );
}
