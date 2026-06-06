import { useState } from 'react';
import { useBackAwareClose, useRegisterBackClose } from '../context/BackStackContext';
import ModalShell from './ui/ModalShell';

export default function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirm',
  secondaryLabel,
  onSecondary,
  danger = false,
}) {
  const [busy, setBusy] = useState(false);
  const close = useBackAwareClose(onClose);
  useRegisterBackClose(isOpen, onClose);

  const handleConfirm = async () => {
    setBusy(true);
    try {
      await onConfirm?.();
      close();
    } catch (err) {
      console.error(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <ModalShell isOpen={isOpen} onClose={onClose} title={title} size="md">
      <section className="space-y-5">
        <p className="text-sm text-textMuted leading-relaxed">{message}</p>
        {secondaryLabel && (
          <button
            type="button"
            onClick={() => onSecondary?.()}
            disabled={busy}
            className="w-full py-3 rounded-xl border border-accent/30 text-accent font-semibold text-sm active:bg-fill/40 disabled:opacity-50"
          >
            {secondaryLabel}
          </button>
        )}
        <section className="flex gap-3">
          <button
            type="button"
            onClick={close}
            disabled={busy}
            className="flex-1 py-3 rounded-xl border border-glassBorder text-textMain font-semibold text-sm hover:bg-cardBg transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={busy}
            className={`flex-1 py-3 rounded-xl font-semibold text-sm transition-colors disabled:opacity-50 ${
              danger
                ? 'bg-danger text-white hover:opacity-90'
                : 'bg-accent text-[var(--color-accent-fg)] hover:opacity-90'
            }`}
          >
            {busy ? 'Working…' : confirmLabel}
          </button>
        </section>
      </section>
    </ModalShell>
  );
}
