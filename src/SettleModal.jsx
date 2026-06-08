import { useState, useEffect } from 'react';
import { liveFormat, cleanNum, sanitizeAmountInput, formatAmountInput } from './utils';
import { DEFAULT_PAYMENT_METHOD, OFFLINE_SAVED_MSG } from './constants';
import { newExpenseId } from './utils/ids';
import { useBackAwareClose, useRegisterBackClose } from './context/BackStackContext';
import ModalShell from './components/ui/ModalShell';

export default function SettleModal({
  vault,
  isOpen,
  onClose,
  pendingBalance,
  monthAvailable = 0,
  selectedMonth,
  selectedYear,
  onSuccess,
  onError,
}) {
  const [amount, setAmount] = useState('');
  const [saving, setSaving] = useState(false);
  const suggestedPayable = Math.max(0, Math.min(pendingBalance, monthAvailable));
  const cleanAmount = cleanNum(amount);
  const exceedsMonthAvailable = cleanAmount > suggestedPayable && suggestedPayable > 0;

  useEffect(() => {
    if (isOpen) {
      const seedAmount = suggestedPayable > 0 ? suggestedPayable : pendingBalance;
      setAmount(formatAmountInput(seedAmount.toString()));
    }
  }, [isOpen, pendingBalance, suggestedPayable]);

  const close = useBackAwareClose(onClose);
  useRegisterBackClose(isOpen, onClose);

  if (!isOpen) return null;

  const handleSave = async () => {
    if (!amount || cleanAmount <= 0) {
      onError?.('Enter a valid payment amount');
      return;
    }
    if (cleanAmount > pendingBalance) {
      onError?.(
        `Amount cannot exceed ${vault.currency}${liveFormat(pendingBalance.toString())} owed`,
      );
      return;
    }

    const now = new Date();
    const isCurrentMonth =
      selectedMonth === now.getMonth() && selectedYear === now.getFullYear();

    let settleDate;
    if (isCurrentMonth) {
      settleDate = now;
    } else {
      const lastDay = new Date(selectedYear, selectedMonth + 1, 0).getDate();
      settleDate = new Date(selectedYear, selectedMonth, lastDay, 12, 0, 0);
    }

    setSaving(true);
    try {
      const result = await vault.logTransaction({
        id: newExpenseId(),
        desc: 'Credit Card Bill',
        amount,
        category: 'Settlement',
        method: DEFAULT_PAYMENT_METHOD,
        type: 'payment',
        timestamp: settleDate.getTime(),
        month: selectedMonth,
        year: selectedYear,
        displayDate: settleDate.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
      });
      onSuccess?.(result?.queued ? OFFLINE_SAVED_MSG : undefined);
      close();
    } catch (err) {
      onError?.(err.message || 'Could not record payment');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell isOpen={isOpen} onClose={onClose} title="Settle Card" subtitle="Record a payment">
      <section className="space-y-5">
        <article className="rounded-xl p-4 border border-glassBorder bg-cardBg text-center">
          <p className="text-[11px] font-bold text-textMuted tracking-widest mb-1">Amount Owed</p>
          <p className="text-danger text-xl font-extrabold">
            {vault.currency}
            {liveFormat(pendingBalance.toString())}
          </p>
          <p className="text-[10px] text-textSubtle mt-1">All-time card balance</p>
          <p className="text-[10px] text-textMuted mt-1.5">
            Can pay this month: {vault.currency}
            {liveFormat(suggestedPayable.toString())}
          </p>
        </article>

        <section>
          <label className="text-[11px] font-bold tracking-widest text-textMuted mb-2 block">
            Payment Amount
          </label>
          <section className="relative flex items-center">
            <span className="absolute left-4 text-textMain text-xl font-extrabold">
              {vault.currency}
            </span>
            <input
              type="text"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(sanitizeAmountInput(e.target.value))}
              onBlur={(e) => setAmount(formatAmountInput(e.target.value))}
              className="input-field w-full rounded-xl py-4 pl-10 pr-4 text-success text-2xl font-extrabold"
              autoFocus
            />
          </section>
          <p className="text-[10px] text-textSubtle mt-2">
            Payments reduce card balance without affecting category budgets.
          </p>
          {exceedsMonthAvailable && (
            <p className="text-[10px] text-danger mt-1.5">
              This payment is above this month&apos;s available balance.
            </p>
          )}
        </section>

        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="w-full py-4 rounded-xl bg-accent text-[var(--color-accent-fg)] hover:opacity-90 font-bold text-sm transition-opacity disabled:opacity-50"
        >
          {saving ? 'Saving…' : 'Confirm Payment'}
        </button>
      </section>
    </ModalShell>
  );
}
