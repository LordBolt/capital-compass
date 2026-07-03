import { useCallback, useRef } from 'react';
import { X } from 'lucide-react';
import { useBackManualClose } from '../../context/BackStackContext';
import { useVisualViewportInset } from '../../hooks/useVisualViewportInset';

const MODAL_MAX_H =
  'min(85dvh, calc(100dvh - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px) - 2rem))';

export default function ModalShell({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  size = 'md',
  variant = 'centered',
}) {
  const notifyManualClose = useBackManualClose();
  const scrollRef = useRef(null);
  const { height: vvHeight, offsetTop: vvOffsetTop, keyboard } = useVisualViewportInset(isOpen);
  const keyboardOpen = keyboard > 0;

  const handleFocusIn = useCallback((e) => {
    const target = e.target;
    if (!(target instanceof HTMLElement)) return;
    if (!target.matches('input, textarea, select')) return;

    requestAnimationFrame(() => {
      setTimeout(() => {
        if (typeof target.scrollIntoView === 'function') {
          target.scrollIntoView({ block: 'center', behavior: 'smooth' });
        }
      }, 300);
    });
  }, []);

  if (!isOpen) return null;

  const viewportFrameStyle =
    vvHeight != null
      ? {
          top: `${vvOffsetTop}px`,
          height: `${vvHeight}px`,
          bottom: 'auto',
        }
      : undefined;

  const scrollPaddingStyle =
    keyboard > 0
      ? { paddingBottom: `calc(${keyboard}px + 1.5rem)` }
      : undefined;

  const maxW = size === 'lg' ? 'max-w-lg' : 'max-w-md';

  const handleClose = () => {
    notifyManualClose();
    onClose();
  };

  const header = (
    <header
      className={`shrink-0 px-4 pt-4 pb-3.5 border-b border-glassBorder bg-cardBg ${
        variant === 'fullscreen' ? 'safe-top' : 'sticky top-0 z-10 rounded-t-2xl'
      }`}
    >
      <div className="flex items-center gap-2 min-h-11">
        <h2
          id="modal-title"
          className="flex-1 min-w-0 text-lg font-bold text-textMain tracking-tight leading-tight"
        >
          {title}
        </h2>
        <button
          type="button"
          onClick={handleClose}
          className="modal-close-btn shrink-0 flex items-center justify-center w-11 h-11 -mr-1.5 rounded-xl text-textMuted hover:text-textMain hover:bg-fill active:bg-fill/60 transition-colors"
          aria-label="Close"
        >
          <X size={22} strokeWidth={2.25} aria-hidden />
        </button>
      </div>
      {subtitle && (
        <p className="text-sm text-textMuted mt-1.5 leading-snug pr-1">{subtitle}</p>
      )}
    </header>
  );

  if (variant === 'fullscreen') {
    return (
      <div
        className="fixed inset-x-0 z-50 flex flex-col bg-bgDeep animate-overlay-in md:inset-0 md:items-center md:justify-center md:p-4 md:bg-[var(--color-overlay)]"
        style={viewportFrameStyle}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        onClick={(e) => {
          if (e.target === e.currentTarget && window.matchMedia('(min-width: 768px)').matches) {
            handleClose();
          }
        }}
      >
        <div
          className={`flex flex-col w-full h-full min-h-0 overflow-hidden md:h-auto md:rounded-2xl md:border md:border-glassBorder md:bg-cardBg md:shadow-2xl md:animate-modal-in ${maxW}`}
          style={{
            maxHeight:
              typeof window !== 'undefined' && window.matchMedia('(min-width: 768px)').matches
                ? MODAL_MAX_H
                : undefined,
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {header}
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto overscroll-contain px-5 pt-4 pb-8 safe-bottom [-webkit-overflow-scrolling:touch]"
            style={scrollPaddingStyle}
            onFocusCapture={handleFocusIn}
          >
            {children}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`fixed z-50 flex px-3 animate-overlay-in sm:px-4 ${
        keyboardOpen ? 'items-start justify-center' : 'items-center justify-center'
      } ${vvHeight != null ? 'inset-x-0' : 'inset-0'}`}
      style={{
        backgroundColor: 'var(--color-overlay)',
        paddingTop: keyboardOpen
          ? '0.5rem'
          : 'max(0.75rem, env(safe-area-inset-top, 0px))',
        paddingBottom: keyboardOpen
          ? '0.5rem'
          : 'max(0.75rem, env(safe-area-inset-bottom, 0px))',
        ...viewportFrameStyle,
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={handleClose}
    >
      <div
        className={`w-full ${maxW} flex flex-col min-w-0 min-h-0 overflow-hidden rounded-2xl border border-glassBorder bg-cardBg shadow-2xl animate-modal-in mx-auto`}
        style={{ maxHeight: MODAL_MAX_H }}
        onClick={(e) => e.stopPropagation()}
      >
        {header}
        <div
          ref={scrollRef}
          className="overflow-y-auto overscroll-contain px-5 pt-4 pb-6 [-webkit-overflow-scrolling:touch]"
          style={scrollPaddingStyle}
          onFocusCapture={handleFocusIn}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
