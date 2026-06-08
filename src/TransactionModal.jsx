import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { BookmarkPlus, Calendar, Check, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  liveFormat,
  cleanNum,
  parseAdjustBy,
  formatAdjustByInput,
  sanitizeAmountInput,
  formatAmountInput,
  formatAdjustByOnBlur,
} from './utils';
import { wouldCcDeleteCauseNegativeBalance } from './utils/financeMath';
import {
  categoryColor,
  CAT_COLORS,
  INCOME_COLORS,
  ALL_BUDGET_CATEGORIES,
  normalizeEntryCategory,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
  DEFAULT_PAYMENT_METHOD,
  INCOME_RECEIPT_METHODS,
  DEFAULT_INCOME_RECEIPT_METHOD,
  getDefaultDescriptionForCategory,
  ENTRY_TYPE_DESCRIPTION_HINTS,
  OFFLINE_SAVED_MSG,
} from './constants';
import { newExpenseId } from './utils/ids';
import { useBackAwareClose, useRegisterBackClose } from './context/BackStackContext';
import ModalShell from './components/ui/ModalShell';
import ConfirmDialog from './components/ConfirmDialog';
import {
  loadEntryTemplates,
  removeEntryTemplate,
  upsertEntryTemplate,
} from './utils/entryTemplates';

const METHOD_STORAGE_KEY = 'cc-last-payment-method';

const FIELD_LABEL = 'text-[11px] font-bold text-textMuted mb-2 block';

const ENTRY_TYPES = [
  { id: 'expense', label: 'Out' },
  { id: 'income', label: 'In' },
  { id: 'reversal', label: 'Refund' },
];

function formatEntryDate(timestamp) {
  return new Date(timestamp).toLocaleDateString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatIsoDateDisplay(dateStr) {
  if (!dateStr) return 'Select Date';
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function shiftIsoDate(dateStr, deltaDays, minStr, maxStr) {
  if (!dateStr) return dateStr;
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + deltaDays);
  const next = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  if (next < minStr) return minStr;
  if (next > maxStr) return maxStr;
  return next;
}

function entryTypeLabel(type) {
  const labels = {
    expense: 'Out',
    income: 'In',
    reversal: 'Refund',
    payment: 'Card Payment',
  };
  return labels[type] || type;
}

function colorForEntryPart(item, part) {
  if (part === 'type') {
    if (item.type === 'income') return 'var(--color-success)';
    if (item.type === 'payment') return 'var(--color-success)';
    if (item.type === 'reversal') return categoryColor(item.category) || 'var(--color-warning)';
    return categoryColor(item.category);
  }
  if (part === 'category') {
    if (item.type === 'income') return INCOME_COLORS[item.category] || 'var(--color-success)';
    if (item.type === 'payment') return 'var(--color-success)';
    return categoryColor(item.category) || 'var(--color-text-muted)';
  }
  return 'var(--color-text-muted)';
}

function EditEntrySummary({ item }) {
  return (
    <section className="rounded-xl bg-fill/30 px-3 py-2.5 text-center space-y-1.5">
      <p className="text-sm font-semibold flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5">
        <span style={{ color: colorForEntryPart(item, 'type') }}>{entryTypeLabel(item.type)}</span>
        <span className="text-textSubtle" aria-hidden>
          ·
        </span>
        <span style={{ color: colorForEntryPart(item, 'category') }}>{item.category}</span>
        {item.method && (
          <>
            <span className="text-textSubtle" aria-hidden>
              ·
            </span>
            <span style={{ color: colorForEntryPart(item, 'category') }}>{item.method}</span>
          </>
        )}
      </p>
      <p className="text-xs text-textMuted flex items-center justify-center gap-1.5">
        <Calendar size={14} className="shrink-0" aria-hidden />
        <time dateTime={new Date(item.timestamp).toISOString()}>{formatEntryDate(item.timestamp)}</time>
      </p>
    </section>
  );
}

function CategoryList({ categories, colors, value, onChange, disabled }) {
  return (
    <section className="grid grid-cols-2 gap-2">
      {categories.map((cat) => {
        const selected = value === cat;
        const tint = colors[cat];

        return (
          <button
            key={cat}
            type="button"
            disabled={disabled}
            onClick={() => onChange(cat)}
            className={`flex items-center gap-2.5 rounded-xl border px-3 py-3 text-left transition-colors disabled:opacity-50 ${
              selected
                ? 'border-accent bg-accent-soft'
                : 'border-glassBorder bg-fill/20 active:bg-fill/40'
            }`}
          >
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ backgroundColor: tint }}
              aria-hidden
            />
            <span
              className={`flex-1 min-w-0 text-sm leading-snug ${
                selected ? 'font-semibold text-textMain' : 'font-medium text-textMuted'
              }`}
            >
              {cat}
            </span>
            {selected && <Check size={16} strokeWidth={2.5} className="text-accent shrink-0" />}
          </button>
        );
      })}
    </section>
  );
}

function resolveMethodForType(entryType, rawMethod) {
  if (entryType === 'income') {
    return INCOME_RECEIPT_METHODS.includes(rawMethod) ? rawMethod : DEFAULT_INCOME_RECEIPT_METHOD;
  }
  if (entryType === 'expense' || entryType === 'reversal') {
    return PAYMENT_METHODS.includes(rawMethod) ? rawMethod : DEFAULT_PAYMENT_METHOD;
  }
  return rawMethod || DEFAULT_PAYMENT_METHOD;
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
  finance,
  isOpen,
  onClose,
  editingItem,
  selectedMonth,
  selectedYear,
  seedTemplate,
  onSuccess,
  onError,
}) {
  const [type, setType] = useState('expense');
  const [amount, setAmount] = useState('');
  const [desc, setDesc] = useState('');
  const [category, setCategory] = useState('');
  const [method, setMethod] = useState(DEFAULT_PAYMENT_METHOD);
  const [dateVal, setDateVal] = useState('');
  const [adjustBy, setAdjustBy] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [templates, setTemplates] = useState(() => loadEntryTemplates());
  const dateInputRef = useRef(null);

  const openDatePicker = useCallback(() => {
    const input = dateInputRef.current;
    if (!input) return;
    if (typeof input.showPicker === 'function') {
      input.showPicker();
    } else {
      input.focus();
    }
  }, []);

  const yyyy = selectedYear;
  const mm = String(selectedMonth + 1).padStart(2, '0');
  const lastDay = new Date(selectedYear, selectedMonth + 1, 0).getDate();
  const minDateStr = `${yyyy}-${mm}-01`;
  const maxDateStr = `${yyyy}-${mm}-${String(lastDay).padStart(2, '0')}`;

  const isOutflow = type === 'expense' || type === 'reversal';
  const isIncome = type === 'income';
  const methodOptions = isIncome ? INCOME_RECEIPT_METHODS : PAYMENT_METHODS;
  const methodValue = methodOptions.includes(method)
    ? method
    : isIncome
      ? DEFAULT_INCOME_RECEIPT_METHOD
      : DEFAULT_PAYMENT_METHOD;
  const activeCategories = isOutflow ? ALL_BUDGET_CATEGORIES : INCOME_CATEGORIES;
  const activeColors = isOutflow ? CAT_COLORS : INCOME_COLORS;

  const descPlaceholder = category
    ? getDefaultDescriptionForCategory(type, category)
    : ENTRY_TYPE_DESCRIPTION_HINTS[type] || ENTRY_TYPE_DESCRIPTION_HINTS.expense;

  const adjustDelta = parseAdjustBy(adjustBy);
  const adjustedTotal =
    editingItem && adjustBy.trim()
      ? cleanNum(amount) + adjustDelta
      : null;

  const applyTemplate = useCallback((tpl) => {
    const tplType = tpl.type || 'expense';
    setType(tplType);
    setCategory(normalizeEntryCategory(tpl.category || ''));
    setDesc(tpl.desc || '');
    setMethod(resolveMethodForType(tplType, tpl.method || DEFAULT_PAYMENT_METHOD));
    if (tpl.amount) setAmount(liveFormat(String(tpl.amount)));
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    if (editingItem) {
      setType(editingItem.type);
      setAmount(liveFormat(editingItem.amount.toString()));
      setDesc(editingItem.desc);
      setCategory(normalizeEntryCategory(editingItem.category || ''));
      setMethod(
        resolveMethodForType(
          editingItem.type,
          editingItem.method ||
            (typeof window !== 'undefined'
              ? localStorage.getItem(METHOD_STORAGE_KEY)
              : null) ||
            DEFAULT_PAYMENT_METHOD,
        ),
      );
      const d = new Date(editingItem.timestamp);
      setDateVal(
        `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
      );
      setAdjustBy('');
    } else {
      setType('expense');
      setAmount('');
      setDesc('');
      setCategory('');
      setMethod(
        (typeof window !== 'undefined' && localStorage.getItem(METHOD_STORAGE_KEY)) ||
          DEFAULT_PAYMENT_METHOD,
      );
      const now = new Date();
      if (now.getMonth() === selectedMonth && now.getFullYear() === selectedYear) {
        setDateVal(`${yyyy}-${mm}-${String(now.getDate()).padStart(2, '0')}`);
      } else {
        setDateVal(maxDateStr);
      }
      setAdjustBy('');
    }
    if (!editingItem && seedTemplate) {
      applyTemplate(seedTemplate);
    }
  }, [editingItem, isOpen, selectedMonth, selectedYear, maxDateStr, yyyy, mm, seedTemplate, applyTemplate]);

  const closeDeleteConfirm = useCallback(() => setDeleteConfirm(false), []);
  const close = useBackAwareClose(onClose);

  const refreshTemplates = useCallback(() => {
    setTemplates(loadEntryTemplates());
  }, []);

  const offerUndoDelete = useCallback(
    async (snapshot) => {
      const result = await vault.deleteTransaction(snapshot.id);
      close();
      onSuccess?.(result?.queued ? OFFLINE_SAVED_MSG : 'Transaction deleted', {
        action: {
          label: 'Undo',
          onClick: async () => {
            try {
              await vault.logTransaction(snapshot);
              onSuccess?.('Transaction restored');
            } catch (err) {
              onError?.(err.message || 'Could not restore');
            }
          },
        },
      });
    },
    [vault, close, onSuccess, onError],
  );

  const canSaveTemplate = useMemo(
    () => !editingItem && desc.trim() && category,
    [editingItem, desc, category],
  );
  const outflowUsable = useMemo(() => {
    if (!finance?.categoryStats || !category || type !== 'expense') return null;
    const stats = finance.categoryStats[category];
    if (!stats) return null;
    return stats.usable;
  }, [finance, category, type]);
  const enteredAmount = cleanNum(amount);
  const exceedsUsable =
    outflowUsable != null &&
    enteredAmount > 0 &&
    enteredAmount > outflowUsable &&
    !editingItem &&
    type === 'expense';

  useRegisterBackClose(isOpen, onClose);
  useRegisterBackClose(deleteConfirm, closeDeleteConfirm);

  if (!isOpen) return null;

  const validateCcDelete = () => {
    if (wouldCcDeleteCauseNegativeBalance(vault.expenses, editingItem)) {
      onError?.(
        'Cannot delete: this would make your card balance negative. Remove settlement payments first.',
      );
      return false;
    }
    return true;
  };

  const executeDelete = async () => {
    if (!validateCcDelete()) return;
    const snapshot = { ...editingItem };
    try {
      await offerUndoDelete(snapshot);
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
        <ModalShell isOpen={isOpen} onClose={onClose} title="Settlement Locked">
          <section className="space-y-5">
            <article className="rounded-xl p-5 border border-danger/30 bg-cardBg text-center text-sm text-textMuted">
              Settlements protect balance calculations and cannot be edited. Delete and create a new one if needed.
            </article>
            <button
              type="button"
              onClick={requestDelete}
              className="w-full py-4 rounded-xl bg-danger/10 border border-danger/30 text-danger hover:bg-danger hover:text-white font-bold text-sm"
            >
              Delete Settlement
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
    if (!editingItem && !dateVal) {
      onError?.('Select a date');
      return;
    }

    let finalAmount = amount;
    if (editingItem && adjustBy.trim()) {
      const total = cleanNum(amount) + adjustDelta;
      if (total <= 0) {
        onError?.('Amount after adjustment must be greater than zero');
        return;
      }
      finalAmount = liveFormat(String(total));
    }

    const entryDate = editingItem
      ? new Date(editingItem.timestamp)
      : (() => {
          const [inputYear, inputMonth, inputDay] = dateVal.split('-').map(Number);
          return new Date(inputYear, inputMonth - 1, inputDay);
        })();
    let finalTimestamp = entryDate.getTime();

    if (!editingItem && new Date().toDateString() === entryDate.toDateString()) {
      entryDate.setHours(new Date().getHours(), new Date().getMinutes(), new Date().getSeconds());
      finalTimestamp = entryDate.getTime();
    }

    const payload = {
      ...editingItem,
      id: editingItem?.id || newExpenseId(),
      desc,
      amount: finalAmount,
      category: normalizeEntryCategory(category),
      method: isOutflow || isIncome ? methodValue : DEFAULT_PAYMENT_METHOD,
      type,
      timestamp: finalTimestamp,
      month: entryDate.getMonth(),
      year: entryDate.getFullYear(),
      displayDate: entryDate.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
    };

    if (isOutflow && methodValue) {
      localStorage.setItem(METHOD_STORAGE_KEY, methodValue);
    }

    setSaving(true);
    try {
      if (editingItem) {
        const result = await vault.updateTransaction(payload.id, payload);
        onSuccess?.(result?.queued ? OFFLINE_SAVED_MSG : 'Transaction updated');
      } else {
        const result = await vault.logTransaction(payload);
        onSuccess?.(result?.queued ? OFFLINE_SAVED_MSG : 'Transaction saved');
      }
      close();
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
        title={editingItem ? 'Edit Entry' : 'New Entry'}
        subtitle={
          editingItem
            ? 'Change the amount or description, or delete this entry'
            : 'Add spending, income, or a refund for this month'
        }
        size="lg"
        variant="centered"
      >
        <section className="space-y-5">
          {editingItem && (
            <EditEntrySummary item={editingItem} />
          )}
          {exceedsUsable && (
            <article className="rounded-xl border border-danger/30 bg-danger/10 p-3 text-xs text-textMain">
              This amount is above the bucket&apos;s usable now amount ({vault.currency}
              {liveFormat(String(outflowUsable))}). You can still save it, but month balance may go negative.
            </article>
          )}

          {!editingItem && templates.length > 0 && (
            <section>
              <label className={FIELD_LABEL}>Quick Templates</label>
              <section className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
                {templates.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => applyTemplate(tpl)}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      removeEntryTemplate(tpl.id);
                      refreshTemplates();
                    }}
                    className="shrink-0 px-3 py-2.5 rounded-xl border border-glassBorder bg-cardBg text-xs font-semibold text-textMain active:bg-fill/50 max-w-[9rem] truncate"
                    title="Long-press to remove"
                  >
                    {tpl.label || tpl.desc}
                  </button>
                ))}
              </section>
            </section>
          )}

          {!editingItem && (
            <section className="surface-card p-4 space-y-4">
              <section>
                <label className={FIELD_LABEL}>Type</label>
                <SegmentRow
                  options={ENTRY_TYPES.map(({ id, label }) => ({ id, label }))}
                  value={type}
                  onChange={(id) => {
                    setType(id);
                    setCategory('');
                    setMethod((m) => resolveMethodForType(id, m));
                  }}
                />
              </section>

              <section>
                <label className={FIELD_LABEL}>Amount</label>
                <section className="relative entry-amount-slot entry-amount-slot--hero">
                  <span className="absolute left-4 top-1/2 z-[1] -translate-y-1/2 text-2xl font-bold text-textMuted pointer-events-none">
                    {vault.currency}
                  </span>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={amount}
                    onChange={(e) => setAmount(sanitizeAmountInput(e.target.value))}
                    onBlur={(e) => setAmount(formatAmountInput(e.target.value))}
                    className="input-field w-full rounded-xl pl-12 pr-4 text-3xl font-bold text-left"
                    autoFocus
                  />
                </section>
              </section>

              <section>
                <label className={FIELD_LABEL}>Date</label>
                <section className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setDateVal((prev) => shiftIsoDate(prev, -1, minDateStr, maxDateStr))
                    }
                    disabled={!dateVal || dateVal <= minDateStr}
                    className="shrink-0 flex items-center justify-center w-11 h-11 rounded-xl border border-glassBorder text-textMain active:bg-fill/40 disabled:opacity-35 disabled:pointer-events-none"
                    aria-label="Previous day"
                  >
                    <ChevronLeft size={20} aria-hidden />
                  </button>
                  <section className="entry-date-slot relative flex-1 min-w-0">
                    <input
                      ref={dateInputRef}
                      type="date"
                      value={dateVal}
                      min={minDateStr}
                      max={maxDateStr}
                      onChange={(e) => setDateVal(e.target.value)}
                      className="entry-date-input-native"
                      tabIndex={-1}
                      aria-hidden
                    />
                    <button
                      type="button"
                      onClick={openDatePicker}
                      className="entry-date-display input-field w-full h-11 rounded-xl px-3 text-sm font-semibold flex items-center gap-2.5 text-left"
                      aria-label={`Transaction date, ${formatIsoDateDisplay(dateVal)}`}
                    >
                      <Calendar size={16} className="shrink-0 text-textMuted" aria-hidden />
                      <span className="flex-1 tabular-nums text-textMain">
                        {formatIsoDateDisplay(dateVal)}
                      </span>
                    </button>
                  </section>
                  <button
                    type="button"
                    onClick={() =>
                      setDateVal((prev) => shiftIsoDate(prev, 1, minDateStr, maxDateStr))
                    }
                    disabled={!dateVal || dateVal >= maxDateStr}
                    className="shrink-0 flex items-center justify-center w-11 h-11 rounded-xl border border-glassBorder text-textMain active:bg-fill/40 disabled:opacity-35 disabled:pointer-events-none"
                    aria-label="Next day"
                  >
                    <ChevronRight size={20} aria-hidden />
                  </button>
                </section>
              </section>
            </section>
          )}

          {editingItem && (
            <section className="surface-card p-4 space-y-4">
              <section>
                <label className={FIELD_LABEL}>Amount</label>
                <section className="relative entry-amount-slot">
                  <span className="absolute left-4 top-1/2 z-[1] -translate-y-1/2 text-xl font-extrabold text-textMuted pointer-events-none">
                    {vault.currency}
                  </span>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={amount}
                    onChange={(e) => setAmount(sanitizeAmountInput(e.target.value))}
                    onBlur={(e) => setAmount(formatAmountInput(e.target.value))}
                    className="input-field w-full rounded-xl pl-10 pr-4 text-2xl font-extrabold leading-none"
                    placeholder="0"
                  />
                </section>
              </section>
            </section>
          )}

          {editingItem && (
            <section>
              <label className={FIELD_LABEL}>Adjust By</label>
              <section className="relative entry-amount-slot">
                <span className="absolute left-4 top-1/2 z-[1] -translate-y-1/2 text-base font-bold text-textMuted pointer-events-none">
                  {vault.currency}
                </span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={adjustBy}
                  onChange={(e) => setAdjustBy(formatAdjustByInput(e.target.value))}
                  onBlur={(e) => setAdjustBy(formatAdjustByOnBlur(e.target.value))}
                  className="input-field w-full rounded-xl pl-10 pr-4 text-lg font-semibold"
                  placeholder="500 to add, −200 to subtract"
                />
              </section>
              {adjustedTotal != null && (
                <p className="text-xs text-textMuted mt-2 font-medium">
                  New total: {vault.currency}
                  {liveFormat(String(adjustedTotal))}
                </p>
              )}
              <p className="text-[11px] text-textMuted mt-1.5">
                Enter an amount to add, or start with − to subtract.
              </p>
            </section>
          )}

          {!editingItem && (
            <section className="surface-card p-4 space-y-4">
              <section>
                <label className={FIELD_LABEL}>Category</label>
                <CategoryList
                  categories={activeCategories}
                  colors={activeColors}
                  value={category}
                  onChange={setCategory}
                />
              </section>

              {(isOutflow || isIncome) && (
                <section>
                  <label className={FIELD_LABEL}>
                    {isIncome ? 'Received Via' : 'Payment Method'}
                  </label>
                  <SegmentRow
                    options={methodOptions.map((pm) => ({ id: pm, label: pm }))}
                    value={methodValue}
                    onChange={setMethod}
                  />
                </section>
              )}

              <section>
                <label className={FIELD_LABEL}>Description</label>
                <input
                  type="text"
                  value={desc}
                  onChange={(e) => setDesc(e.target.value)}
                  className="input-field w-full rounded-xl py-3.5 px-4 font-medium text-[15px]"
                  placeholder={descPlaceholder}
                />
              </section>
            </section>
          )}

          {editingItem && (
            <section>
              <label className={FIELD_LABEL}>Description</label>
              <input
                type="text"
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                className="input-field w-full rounded-xl py-4 px-4 font-medium text-[15px]"
                placeholder={descPlaceholder}
              />
            </section>
          )}

          {canSaveTemplate && (
            <button
              type="button"
              onClick={() => {
                upsertEntryTemplate({
                  label: desc.trim().slice(0, 24),
                  type,
                  category: normalizeEntryCategory(category),
                  method: isOutflow || isIncome ? methodValue : DEFAULT_PAYMENT_METHOD,
                  desc: desc.trim(),
                  amount: amount.replace(/,/g, ''),
                });
                refreshTemplates();
                onSuccess?.('Saved as template');
              }}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border border-dashed border-glassBorder text-sm font-semibold text-textMuted active:bg-fill/30"
            >
              <BookmarkPlus size={18} />
              Save as Template
            </button>
          )}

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
              className={`${editingItem ? 'flex-[2]' : 'w-full'} py-4 rounded-xl font-bold text-sm disabled:opacity-50 btn-primary`}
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
        message="You can undo for a few seconds after deleting."
        confirmLabel="Delete"
        danger
      />
    </>
  );
}
