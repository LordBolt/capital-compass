import { X } from 'lucide-react';
import { useBackManualClose } from '../../context/BackStackContext';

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
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-3 md:p-4 backdrop-blur-sm animate-fade-in"
      style={{ backgroundColor: 'var(--color-overlay)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={handleClose}
    >
      <div
        className={`w-full ${maxW} rounded-t-2xl md:rounded-2xl border border-glassBorder bg-cardBg shadow-2xl overflow-hidden animate-slide-up flex flex-col max-h-[min(90dvh,calc(100dvh-env(safe-area-inset-top,0px)-env(safe-area-inset-bottom,0px)-1.5rem))]`}
        onClick={(e) => e.stopPropagation()}
      >
        <header className="shrink-0 flex items-start justify-between gap-4 p-5 md:p-6 pb-4 border-b border-glassBorder">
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
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 md:p-6 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom,0px))]">
          {children}
        </div>
      </div>
    </div>
  );
}
