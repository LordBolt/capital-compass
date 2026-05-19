import { X } from 'lucide-react';
import { useBackManualClose } from '../../context/BackStackContext';

const SHEET_MAX_H =
  'min(86svh, calc(100svh - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px) - 0.5rem))';

export default function ModalShell({ isOpen, onClose, title, subtitle, children, size = 'md' }) {
  const notifyManualClose = useBackManualClose();

  if (!isOpen) return null;

  const maxW = size === 'lg' ? 'max-w-lg' : 'max-w-md';

  const handleClose = () => {
    notifyManualClose();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col justify-end md:items-center md:justify-center md:p-4 backdrop-blur-sm animate-fade-in"
      style={{ backgroundColor: 'var(--color-overlay)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={handleClose}
    >
      <div
        className={`w-full ${maxW} md:mx-auto flex flex-col min-h-0 overflow-hidden rounded-t-2xl md:rounded-2xl border border-glassBorder bg-cardBg shadow-2xl animate-slide-up`}
        style={{
          maxHeight: SHEET_MAX_H,
          paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom, 0px))',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <header className="shrink-0 flex items-start justify-between gap-4 px-5 md:px-6 pt-5 md:pt-6 pb-4 border-b border-glassBorder">
          <div className="min-w-0">
            <h2 id="modal-title" className="text-lg font-bold text-textMain tracking-tight">
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs font-medium text-textMuted mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-2 -mr-2 rounded-xl text-textMuted hover:text-textMain hover:bg-fill transition-colors shrink-0"
            aria-label="Close"
          >
            <X size={22} />
          </button>
        </header>
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 md:px-6 pt-4 pb-8 [-webkit-overflow-scrolling:touch]">
          {children}
        </div>
      </div>
    </div>
  );
}
