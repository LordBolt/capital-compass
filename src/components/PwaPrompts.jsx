import { useRegisterSW } from 'virtual:pwa-register/react';
import { RefreshCw, X } from 'lucide-react';
import PwaInstallPrompt from './PwaInstallPrompt';

export default function PwaPrompts() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    immediate: true,
  });

  const installStackOffset = needRefresh ? 1 : 0;

  return (
    <>
      <PwaInstallPrompt stackOffset={installStackOffset} />
      {needRefresh && (
        <section
          className="fixed inset-x-0 z-[150] px-4 pointer-events-none bottom-[calc(3.5rem+env(safe-area-inset-bottom,0px))] md:bottom-6"
          role="region"
          aria-label="App update"
        >
          <section className="pointer-events-auto w-full max-w-lg mx-auto flex items-stretch gap-2 animate-fade-up">
            <button
              type="button"
              onClick={() => updateServiceWorker(true)}
              className="flex-1 flex items-center gap-3 rounded-2xl px-4 py-3.5 text-left border border-accent/40 bg-cardBg shadow-lg active:scale-[0.99] transition-transform min-w-0"
            >
              <RefreshCw size={20} className="text-accent shrink-0" strokeWidth={2.25} />
              <span className="min-w-0">
                <span className="block text-sm font-bold text-textMain">Update available</span>
                <span className="block text-xs text-textMuted font-medium mt-0.5">
                  Tap to reload and get the latest version
                </span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => setNeedRefresh(false)}
              className="shrink-0 rounded-2xl px-3 border border-glassBorder bg-cardBg text-textMuted hover:text-textMain"
              aria-label="Dismiss update notice"
            >
              <X size={18} />
            </button>
          </section>
        </section>
      )}
    </>
  );
}
