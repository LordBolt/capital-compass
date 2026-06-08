import { useState, useEffect, useMemo, useCallback } from 'react';
import { liveFormat, cleanNum, fmt, sanitizeAmountInput, formatAmountInput } from './utils';
import {
  ALL_BUDGET_CATEGORIES,
  MONTH_NAMES,
  OFFLINE_SAVED_MSG,
} from './constants';
import { getPrevMonth, resolveMonthlyConfig } from './utils/monthKeys';
import { budgetsForDisplay, hasStoredBudgetLimits } from './utils/budgetConfig';
import { calcTotalAllocated } from './utils/financeMath';
import { useBackAwareClose, useRegisterBackClose } from './context/BackStackContext';
import ModalShell from './components/ui/ModalShell';
import ConfirmDialog from './components/ConfirmDialog';

function formatBudgetValue(value) {
  return value ? liveFormat(value.toString()) : '';
}

function loadBudgetForm(config) {
  const resolved = budgetsForDisplay(config?.budgets);
  const loaded = {};
  for (const cat of ALL_BUDGET_CATEGORIES) {
    loaded[cat] = formatBudgetValue(resolved[cat]);
  }
  return loaded;
}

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
  const [resetConfirm, setResetConfirm] = useState(false);
  const [income, setIncome] = useState('');
  const [budgets, setBudgets] = useState({});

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
    setBudgets(loadBudgetForm(config));
  }, [isOpen, selectedMonth, year, vault.monthlyConfigs]);

  const close = useBackAwareClose(onClose);
  useRegisterBackClose(isOpen, onClose);
  useRegisterBackClose(resetConfirm, () => setResetConfirm(false));

  const applyEmptyConfig = useCallback(() => {
    setIncome('');
    const cleared = {};
    ALL_BUDGET_CATEGORIES.forEach((cat) => {
      cleared[cat] = '';
    });
    setBudgets(cleared);
  }, []);

  const totalAllocated = useMemo(() => {
    const parsed = {};
    Object.entries(budgets).forEach(([cat, val]) => {
      parsed[cat] = (val || '').replace(/,/g, '');
    });
    return calcTotalAllocated(parsed);
  }, [budgets]);

  const incomeNum = cleanNum((income || '').replace(/,/g, ''));
  const overIncome = incomeNum > 0 && totalAllocated > incomeNum;

  const hasSavedConfig = useMemo(() => {
    const { config } = resolveMonthlyConfig(vault.monthlyConfigs, year, selectedMonth);
    const hasIncome = cleanNum(config.income || '0') > 0;
    return hasIncome || hasStoredBudgetLimits(config.budgets);
  }, [vault.monthlyConfigs, year, selectedMonth]);

  if (!isOpen) return null;

  const handleBudgetChange = (cat, val) => {
    setBudgets((prev) => ({ ...prev, [cat]: sanitizeAmountInput(val) }));
  };

  const handleBudgetBlur = (cat, val) => {
    setBudgets((prev) => ({ ...prev, [cat]: formatAmountInput(val) }));
  };

  const handleCopyFromPrevMonth = () => {
    const { config } = prevMonthConfig;
    if (config.income) {
      setIncome(liveFormat(config.income.toString()));
    }
    setBudgets(loadBudgetForm(config));
    onSuccess?.('Copied income and limits from last month');
  };

  const handleResetMonth = async () => {
    setSaving(true);
    try {
      const { deleted } = await vault.clearMonthlyConfig(year, selectedMonth);
      if (deleted === 0) {
        onError?.('No saved setup for this month');
        throw new Error('Nothing to reset');
      }
      applyEmptyConfig();
      onSuccess?.('Month setup cleared');
    } catch (err) {
      onError?.(err.message || 'Could not reset month setup');
      throw err;
    } finally {
      setSaving(false);
    }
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
      onSuccess?.(result?.queued ? OFFLINE_SAVED_MSG : undefined);
      close();
    } catch (err) {
      onError?.(err.message || 'Could not save configuration');
    } finally {
      setSaving(false);
    }
  };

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
              onChange={(e) => setIncome(sanitizeAmountInput(e.target.value))}
              onBlur={(e) => setIncome(formatAmountInput(e.target.value))}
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
          <section className="flex items-end justify-between gap-3 mb-4">
            <p className="text-[11px] font-bold tracking-widest text-textMuted">
              Category Limits
            </p>
            <section className="text-right shrink-0">
              <p className="text-[10px] font-bold text-textMuted uppercase tracking-wide">
                Total Allocated
              </p>
              <p
                className={`money-display text-base font-bold tabular-nums ${
                  overIncome ? 'text-danger' : 'text-textMain'
                }`}
              >
                {vault.currency}
                {fmt(totalAllocated)}
              </p>
              {incomeNum > 0 && (
                <p className="text-[10px] text-textMuted mt-0.5 tabular-nums">
                  of {vault.currency}
                  {fmt(incomeNum)} income
                </p>
              )}
            </section>
          </section>
          <section className="space-y-3">
            {ALL_BUDGET_CATEGORIES.map((cat) => (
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
                    onBlur={(e) => handleBudgetBlur(cat, e.target.value)}
                    className="input-field w-full rounded-xl py-3 pl-8 pr-3 text-textMain font-bold"
                    placeholder="0"
                  />
                </section>
              </section>
            ))}
          </section>
        </section>

        <section className="flex flex-col gap-2">
          <button
            type="button"
            onClick={handleCopyFromPrevMonth}
            className="w-full py-3 rounded-xl border border-glassBorder text-sm font-semibold text-accent active:bg-fill/40"
          >
            Copy from Last Month
          </button>
          {hasSavedConfig && (
            <button
              type="button"
              onClick={() => setResetConfirm(true)}
              disabled={saving}
              className="w-full py-3 rounded-xl border border-danger/30 text-sm font-semibold text-danger active:bg-danger/10 disabled:opacity-50"
            >
              Reset Month Setup
            </button>
          )}
        </section>

        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="w-full py-4 rounded-xl bg-accent text-[var(--color-accent-fg)] hover:opacity-90 font-bold text-sm transition-opacity disabled:opacity-50"
        >
          {saving ? 'Saving…' : 'Save Configuration'}
        </button>
      </section>

      <ConfirmDialog
        isOpen={resetConfirm}
        onClose={() => setResetConfirm(false)}
        onConfirm={handleResetMonth}
        title="Reset Month Setup?"
        message={`Clear base income and category limits for ${monthName} ${year}. Ledger entries are not affected.`}
        confirmLabel="Reset Setup"
        danger
      />
    </ModalShell>
  );
}
