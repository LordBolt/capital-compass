import { useState, useEffect } from 'react';
import { liveFormat } from './utils';
import { BUDGET_CATEGORIES } from './constants';
import { resolveMonthlyConfig } from './utils/monthKeys';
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

  if (!isOpen) return null;

  const handleBudgetChange = (cat, val) => {
    setBudgets((prev) => ({ ...prev, [cat]: liveFormat(val) }));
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
      await vault.saveMonthlyConfig(monthKey, payload);
      onSuccess?.();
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
      title="Month setup"
      subtitle={`${monthName} ${year}`}
    >
      <section className="p-5 md:p-6 space-y-6 max-h-[70vh] overflow-y-auto">
        <section>
          <label className="text-[11px] font-bold tracking-widest text-textMuted mb-2 block">
            Base income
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
              className="w-full bg-bgDeep border border-glassBorder rounded-xl py-4 pl-10 pr-4 text-success text-2xl font-extrabold focus:outline-none focus:border-accentIndigo"
              placeholder="0"
            />
          </section>
        </section>

        <section>
          <p className="text-[11px] font-bold tracking-widest text-textMuted mb-4">
            Category limits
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
                    className="w-full bg-bgDeep border border-glassBorder rounded-xl py-3 pl-8 pr-3 text-textMain font-bold focus:outline-none focus:border-accentIndigo"
                    placeholder="0"
                  />
                </section>
              </section>
            ))}
          </section>
        </section>

        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="w-full py-4 rounded-xl bg-accentIndigo hover:bg-indigo-500 text-white font-bold text-sm transition-colors disabled:opacity-50"
        >
          {saving ? 'Saving…' : 'Save configuration'}
        </button>
      </section>
    </ModalShell>
  );
}
