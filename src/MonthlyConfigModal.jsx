import { useState, useEffect, useMemo } from 'react';
import { liveFormat } from './utils';
import { BUDGET_CATEGORIES, MONTH_NAMES } from './constants';
import { getPrevMonth, resolveMonthlyConfig } from './utils/monthKeys';
import { hasBudgetLimits } from './utils/financeMath';
import { useRegisterBackClose } from './context/BackStackContext';
import ModalShell from './components/ui/ModalShell';

export default function MonthlyConfigModal({
  vault,
  isOpen,
  onClose,
  monthKey,
  monthName,
  year,
  selectedMonth,
  onSuccess,
  onError,
}) {
  const [saving, setSaving] = useState(false);
  const [income, setIncome] = useState('');
  const [budgets, setBudgets] = useState({});

  const monthHasBudgets = useMemo(() => {
    const { config } = resolveMonthlyConfig(vault.monthlyConfigs, year, selectedMonth);
    return hasBudgetLimits(config.budgets || {});
  }, [vault.monthlyConfigs, year, selectedMonth]);

  const prevMonthConfig = useMemo(() => {
    const { monthIndex: prevMonth, year: prevYear } = getPrevMonth(selectedMonth, year);
    const { config } = resolveMonthlyConfig(vault.monthlyConfigs, prevYear, prevMonth);
    return { prevMonth, prevYear, config };
  }, [vault.monthlyConfigs, selectedMonth, year]);

  const prevMonthIncome = prevMonthConfig.config.income
    ? liveFormat(prevMonthConfig.config.income.toString())
    : '';

  useEffect(() => {
    if (!isOpen) return;
    const { config } = resolveMonthlyConfig(vault.monthlyConfigs, year, selectedMonth);
    setIncome(config.income ? liveFormat(config.income.toString()) : '');
    const loaded = {};
    BUDGET_CATEGORIES.forEach((cat) => {
      loaded[cat] = config.budgets?.[cat] ? liveFormat(config.budgets[cat].toString()) : '';
    });
    loaded.Savings = config.budgets?.Savings ? liveFormat(config.budgets.Savings.toString()) : '';
    setBudgets(loaded);
  }, [isOpen, selectedMonth, year, vault.monthlyConfigs]);

  useRegisterBackClose(isOpen, onClose);

  if (!isOpen) return null;

  const handleBudgetChange = (cat, val) => {
    setBudgets((prev) => ({ ...prev, [cat]: liveFormat(val) }));
  };

  const handleCopyFromPrevMonth = () => {
    const { config } = prevMonthConfig;
    if (config.income) {
      setIncome(liveFormat(config.income.toString()));
    }
    const loaded = {};
    BUDGET_CATEGORIES.forEach((cat) => {
      loaded[cat] = config.budgets?.[cat] ? liveFormat(config.budgets[cat].toString()) : '';
    });
    loaded.Savings = config.budgets?.Savings
      ? liveFormat(config.budgets.Savings.toString())
      : '';
    setBudgets(loaded);
    onSuccess?.('Copied income and limits from last month');
  };

  const handleSave = async () => {
    const payload = {
      income: income.replace(/,/g, ''),
      budgets: {},
    };
    Object.keys(budgets).forEach((cat) => {
      payload.budgets[cat] = (budgets[cat] || '').replace(/,/g, '');
    });
    setSaving(true);
    try {
      const result = await vault.saveMonthlyConfig(monthKey, payload);
      onSuccess?.(result?.queued ? 'Saved offline — will sync when you are back online' : undefined);
      onClose();
    } catch (err) {
      onError?.(err.message || 'Could not save configuration');
    } finally {
      setSaving(false);
    }
  };

  const allCategories = [...BUDGET_CATEGORIES, 'Savings'];

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Month Setup"
      subtitle={`${monthName} ${year}`}
    >
      <section className="space-y-6">
        <section>
          <label className="text-[11px] font-bold tracking-widest text-textMuted mb-2 block">
            Base Income
          </label>
          <section className="relative flex items-center">
            <span className="absolute left-4 text-textMain text-xl font-extrabold">
              {vault.currency}
            </span>
            <input
              type="text"
              inputMode="decimal"
              value={income}
              onChange={(e) => setIncome(liveFormat(e.target.value))}
              className="input-field w-full rounded-xl py-4 pl-10 pr-4 text-success text-2xl font-extrabold"
              placeholder="0"
            />
          </section>
          {prevMonthIncome && (
            <p className="text-xs text-textMuted mt-2">
              {MONTH_NAMES[prevMonthConfig.prevMonth]} {prevMonthConfig.prevYear}:{' '}
              {vault.currency}
              {prevMonthIncome}
            </p>
          )}
        </section>

        <section>
          <p className="text-[11px] font-bold tracking-widest text-textMuted mb-4">
            Category Limits
          </p>
          <section className="space-y-3">
            {allCategories.map((cat) => (
              <section key={cat} className="flex items-center gap-3">
                <span className="w-20 text-sm font-semibold text-textMain">{cat}</span>
                <section className="relative flex-1">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-textMuted text-sm font-bold">
                    {vault.currency}
                  </span>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={budgets[cat] || ''}
                    onChange={(e) => handleBudgetChange(cat, e.target.value)}
                    className="input-field w-full rounded-xl py-3 pl-8 pr-3 text-textMain font-bold"
                    placeholder="0"
                  />
                </section>
              </section>
            ))}
          </section>
        </section>

        <button
          type="button"
          onClick={handleCopyFromPrevMonth}
          className="w-full py-3 rounded-xl border border-glassBorder text-sm font-semibold text-accent active:bg-fill/40"
        >
          Copy from Last Month
        </button>

        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="w-full py-4 rounded-xl bg-accent text-[var(--color-accent-fg)] hover:opacity-90 font-bold text-sm transition-opacity disabled:opacity-50"
        >
          {saving ? 'Saving…' : 'Save Configuration'}
        </button>
      </section>
    </ModalShell>
  );
}
