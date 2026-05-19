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
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-4 backdrop-blur-sm animate-fade-in"
      style={{ backgroundColor: 'var(--color-overlay)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={handleClose}
    >
      <div
        className={`w-full ${maxW} rounded-t-2xl md:rounded-2xl border border-glassBorder bg-cardBg shadow-2xl overflow-hidden animate-slide-up`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 p-5 md:p-6 border-b border-glassBorder">
          <div>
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
            className="p-2 -mr-2 rounded-xl text-textMuted hover:text-textMain hover:bg-cardBg transition-colors"
            aria-label="Close"
          >
            <X size={22} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}