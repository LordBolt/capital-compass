import { useState, useEffect } from 'react';
import { Check } from 'lucide-react';
import { liveFormat, cleanNum } from './utils';
import {
  CAT_COLORS,
  INCOME_COLORS,
  OUTFLOW_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
  DEFAULT_PAYMENT_METHOD,
} from './constants';
import ModalShell from './components/ui/ModalShell';
import ConfirmDialog from './components/ConfirmDialog';

const FIELD_LABEL = 'text-[11px] font-bold text-textMuted mb-2 block';

const ENTRY_TYPES = [
  { id: 'expense', label: 'Out' },
  { id: 'income', label: 'In' },
  { id: 'reversal', label: 'Refund' },
];

function saveButtonClass(type) {
  if (type === 'income') return 'btn-income';
  if (type === 'reversal') return 'btn-refund';
  return 'btn-contrast';
}

function CategoryList({ categories, colors, value, onChange, disabled }) {
  return (
    <section className="surface-grouped divide-y divide-[var(--color-border)]">
      {categories.map((cat) => {
        const selected = value === cat;
        const tint = colors[cat];

        return (
          <button
            key={cat}
            type="button"
            disabled={disabled}
            onClick={() => onChange(cat)}
            className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors disabled:opacity-50 ${
              selected ? 'bg-fill/40' : 'active:bg-fill/25'
            }`}
          >
            <span
              className="w-2 h-2 rounded-full shrink-0 opacity-80"
              style={{ backgroundColor: tint }}
              aria-hidden
            />
            <span
              className={`flex-1 text-[15px] ${selected ? 'font-semibold text-textMain' : 'font-medium text-textMuted'}`}
            >
              {cat}
            </span>
            {selected && <Check size={18} strokeWidth={2.5} className="text-accent shrink-0" />}
          </button>
        );
      })}
    </section>
  );
}

function SegmentRow({ options, value, onChange, disabled }) {
  return (
    <section
      className={`segment-track grid gap-1 p-1 rounded-xl h-10 ${
        disabled ? 'opacity-50 pointer-events-none' : ''
      }`}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {options.map(({ id, label }) => (
        <button
          key={id}
          type="button"
          onClick={() => onChange(id)}
          className={`segment-item h-full rounded-lg text-xs font-semibold transition-colors truncate px-1 ${
            value === id ? 'segment-item--active' : ''
          }`}
        >
          {label}
        </button>
      ))}
    </section>
  );
}

export default function TransactionModal({
  vault,
  isOpen,
  onClose,
  editingItem,
  selectedMonth,
  selectedYear,
  onSuccess,
  onError,
}) {
  const [type, setType] = useState('expense');
  const [amount, setAmount] = useState('');
  const [desc, setDesc] = useState('');
  const [category, setCategory] = useState('');
  const [method, setMethod] = useState(DEFAULT_PAYMENT_METHOD);
  const [dateVal, setDateVal] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [saving, setSaving] = useState(false);

  const yyyy = selectedYear;
  const mm = String(selectedMonth + 1).padStart(2, '0');
  const lastDay = new Date(selectedYear, selectedMonth + 1, 0).getDate();
  const minDateStr = `${yyyy}-${mm}-01`;
  const maxDateStr = `${yyyy}-${mm}-${String(lastDay).padStart(2, '0')}`;

  const isOutflow = type === 'expense' || type === 'reversal';
  const fieldsLocked = Boolean(editingItem);
  const activeCategories = isOutflow ? OUTFLOW_CATEGORIES : INCOME_CATEGORIES;
  const activeColors = isOutflow ? CAT_COLORS : INCOME_COLORS;

  const descPlaceholder =
    type === 'income'
      ? 'Salary, gift, bonus…'
      : type === 'reversal'
        ? 'What was refunded?'
        : 'Groceries, rent, bills…';

  useEffect(() => {
    if (!isOpen) return;
    if (editingItem) {
      setType(editingItem.type);
      setAmount(liveFormat(editingItem.amount.toString()));
      setDesc(editingItem.desc);
      setCategory(editingItem.category);
      setMethod(editingItem.method || DEFAULT_PAYMENT_METHOD);
      const d = new Date(editingItem.timestamp);
      setDateVal(
        `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
      );
    } else {
      setType('expense');
      setAmount('');
      setDesc('');
      setCategory('');
      setMethod(DEFAULT_PAYMENT_METHOD);
      const now = new Date();
      if (now.getMonth() === selectedMonth && now.getFullYear() === selectedYear) {
        setDateVal(`${yyyy}-${mm}-${String(now.getDate()).padStart(2, '0')}`);
      } else {
        setDateVal(maxDateStr);
      }
    }
  }, [editingItem, isOpen, selectedMonth, selectedYear, maxDateStr, yyyy, mm]);

  if (!isOpen) return null;

  const validateCcDelete = () => {
    if (editingItem?.method === 'Credit Card' && editingItem?.type === 'expense') {
      const totalCcSpent = vault.expenses
        .filter((e) => e.method === 'Credit Card' && e.type === 'expense')
        .reduce((sum, e) => sum + cleanNum(e.amount), 0);
      const totalCcPaid = vault.expenses
        .filter((e) => e.type === 'payment')
        .reduce((sum, e) => sum + cleanNum(e.amount), 0);
      const hypotheticalDebt = totalCcSpent - cleanNum(editingItem.amount) - totalCcPaid;
      if (hypotheticalDebt < 0) {
        onError?.(
          'Cannot delete: this would make your card balance negative. Remove settlement payments first.',
        );
        return false;
      }
    }
    return true;
  };

  const executeDelete = async () => {
    if (!validateCcDelete()) return;
    try {
      await vault.deleteTransaction(editingItem.id);
      onSuccess?.('Transaction deleted');
      onClose();
    } catch (err) {
      onError?.(err.message || 'Could not delete transaction');
      throw err;
    }
  };

  const requestDelete = () => {
    if (!validateCcDelete()) return;
    setDeleteConfirm(true);
  };

  if (editingItem?.type === 'payment') {
    return (
      <>
        <ModalShell isOpen={isOpen} onClose={onClose} title="Settlement locked">
          <section className="p-5 md:p-6 space-y-5">
            <article className="rounded-xl p-5 border border-danger/30 bg-cardBg text-center text-sm text-textMuted">
              Settlements protect balance calculations and cannot be edited. Delete and create a new one if needed.
            </article>
            <button
              type="button"
              onClick={requestDelete}
              className="w-full py-4 rounded-xl bg-danger/10 border border-danger/30 text-danger hover:bg-danger hover:text-white font-bold text-sm"
            >
              Delete settlement
            </button>
          </section>
        </ModalShell>
        <ConfirmDialog
          isOpen={deleteConfirm}
          onClose={() => setDeleteConfirm(false)}
          onConfirm={executeDelete}
          title="Delete settlement?"
          message="This will change your credit card balance."
          confirmLabel="Delete"
          danger
        />
      </>
    );
  }

  const handleSave = async () => {
    if (!amount || !desc) {
      onError?.('Enter an amount and description');
      return;
    }
    if (!category) {
      onError?.('Select a category');
      return;
    }
    if (!dateVal) {
      onError?.('Select a date');
      return;
    }

    const [inputYear, inputMonth, inputDay] = dateVal.split('-').map(Number);
    const entryDate = new Date(inputYear, inputMonth - 1, inputDay);
    let finalTimestamp = entryDate.getTime();

    if (editingItem) {
      const oldD = new Date(editingItem.timestamp);
      const oldDateVal = `${oldD.getFullYear()}-${String(oldD.getMonth() + 1).padStart(2, '0')}-${String(oldD.getDate()).padStart(2, '0')}`;
      if (dateVal === oldDateVal) {
        finalTimestamp = editingItem.timestamp;
      } else if (new Date().toDateString() === entryDate.toDateString()) {
        entryDate.setHours(new Date().getHours(), new Date().getMinutes(), new Date().getSeconds());
        finalTimestamp = entryDate.getTime();
      }
    } else if (new Date().toDateString() === entryDate.toDateString()) {
      entryDate.setHours(new Date().getHours(), new Date().getMinutes(), new Date().getSeconds());
      finalTimestamp = entryDate.getTime();
    }

    const payload = {
      ...editingItem,
      id: editingItem?.id || Date.now().toString(),
      desc,
      amount,
      category,
      method: isOutflow ? method : DEFAULT_PAYMENT_METHOD,
      type,
      timestamp: finalTimestamp,
      month: entryDate.getMonth(),
      year: entryDate.getFullYear(),
      displayDate: entryDate.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
    };

    setSaving(true);
    try {
      if (editingItem) {
        await vault.updateTransaction(payload.id, payload);
        onSuccess?.('Transaction updated');
      } else {
        await vault.logTransaction(payload);
        onSuccess?.('Transaction saved');
      }
      onClose();
    } catch (err) {
      onError?.(err.message || 'Could not save transaction');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <ModalShell
        isOpen={isOpen}
        onClose={onClose}
        title={editingItem ? 'Edit entry' : 'New entry'}
      >
        <section className="p-5 md:p-6 space-y-5 max-h-[85vh] overflow-y-auto">
          <section className={fieldsLocked ? 'opacity-50 pointer-events-none' : ''}>
            <SegmentRow
              options={ENTRY_TYPES.map(({ id, label }) => ({ id, label }))}
              value={type}
              onChange={(id) => {
                setType(id);
                setCategory('');
              }}
              disabled={fieldsLocked}
            />
          </section>

          {/* Amount + date */}
          <section className="grid grid-cols-1 sm:grid-cols-[1fr_10.5rem] gap-3">
            <section className="min-w-0">
              <label className={FIELD_LABEL}>Amount</label>
              <section className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xl font-extrabold text-textMuted">
                  {vault.currency}
                </span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={amount}
                  onChange={(e) => setAmount(liveFormat(e.target.value))}
                  className="input-field w-full rounded-xl py-4 pl-10 text-2xl font-extrabold"
                  placeholder="0"
                  autoFocus={!editingItem}
                />
              </section>
            </section>
            <section className="min-w-0">
              <label className={FIELD_LABEL}>Date</label>
              <input
                type="date"
                value={dateVal}
                min={minDateStr}
                max={maxDateStr}
                onChange={(e) => setDateVal(e.target.value)}
                className="entry-date-input input-field w-full min-h-[3.75rem] rounded-xl px-3 text-base font-semibold"
              />
            </section>
          </section>

          {/* Category */}
          <section className={fieldsLocked ? 'opacity-50 pointer-events-none' : ''}>
            <label className={FIELD_LABEL}>Category</label>
            <CategoryList
              categories={activeCategories}
              colors={activeColors}
              value={category}
              onChange={setCategory}
              disabled={fieldsLocked}
            />
          </section>

          {/* Payment method — only for outflows */}
          {isOutflow && (
            <section className={fieldsLocked ? 'opacity-50 pointer-events-none' : ''}>
              <label className={FIELD_LABEL}>Paid via</label>
              <SegmentRow
                options={PAYMENT_METHODS.map((pm) => ({ id: pm, label: pm }))}
                value={method}
                onChange={setMethod}
                disabled={fieldsLocked}
              />
            </section>
          )}

          {/* Description */}
          <section>
            <label className={FIELD_LABEL}>Description</label>
            <input
              type="text"
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              className="input-field w-full rounded-xl py-3.5 px-4 font-medium"
              placeholder={descPlaceholder}
            />
          </section>

          {/* Actions */}
          <section className="flex gap-3 pt-1">
            {editingItem && (
              <button
                type="button"
                onClick={requestDelete}
                disabled={saving}
                className="flex-1 py-4 rounded-xl border border-danger/30 text-danger font-bold text-sm hover:bg-danger hover:text-white disabled:opacity-50"
              >
                Delete
              </button>
            )}
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className={`${editingItem ? 'flex-[2]' : 'w-full'} py-4 rounded-xl font-bold text-sm disabled:opacity-50 ${saveButtonClass(type)}`}
            >
              {saving ? 'Saving…' : editingItem ? 'Update' : 'Save'}
            </button>
          </section>
        </section>
      </ModalShell>

      <ConfirmDialog
        isOpen={deleteConfirm}
        onClose={() => setDeleteConfirm(false)}
        onConfirm={executeDelete}
        title="Delete this transaction?"
        message="This action cannot be undone."
        confirmLabel="Delete"
        danger
      />
    </>
  );
}
