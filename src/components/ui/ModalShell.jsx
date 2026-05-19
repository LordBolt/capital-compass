import { X } from 'lucide-react';
import { useBackManualClose } from '../../context/BackStackContext';

const MODAL_MAX_H =
  'min(85dvh, calc(100dvh - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px) - 2rem))';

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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in"
      style={{
        backgroundColor: 'var(--color-overlay)',
        paddingTop: 'max(1rem, env(safe-area-inset-top, 0px))',
        paddingBottom: 'max(1rem, env(safe-area-inset-bottom, 0px))',
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={handleClose}
    >
      <div
        className={`w-full ${maxW} flex flex-col min-h-0 overflow-hidden rounded-2xl border border-glassBorder bg-cardBg shadow-2xl animate-fade-up`}
        style={{ maxHeight: MODAL_MAX_H }}
        onClick={(e) => e.stopPropagation()}
      >
        <header className="sticky top-0 z-10 shrink-0 flex items-start justify-between gap-4 px-5 pt-5 pb-4 border-b border-glassBorder bg-cardBg">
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
        <div className="overflow-y-auto overscroll-contain px-5 pt-4 pb-6 [-webkit-overflow-scrolling:touch]">
          {children}
        </div>
      </div>
    </div>
  );
}
