import { useEffect, useState } from 'react';
import { Download, Share, X } from 'lucide-react';

const DISMISS_KEY = 'cc-install-dismissed';

function isStandaloneDisplay() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    window.navigator.standalone === true
  );
}

function isIos() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

export default function PwaInstallPrompt({ stackOffset = 0 }) {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [dismissed, setDismissed] = useState(
    () => localStorage.getItem(DISMISS_KEY) === '1',
  );
  const [standalone, setStandalone] = useState(true);

  useEffect(() => {
    setStandalone(isStandaloneDisplay());

    const onInstallable = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    window.addEventListener('beforeinstallprompt', onInstallable);
    return () => window.removeEventListener('beforeinstallprompt', onInstallable);
  }, []);

  const dismiss = () => {
    localStorage.setItem(DISMISS_KEY, '1');
    setDismissed(true);
  };

  const install = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setDeferredPrompt(null);
      dismiss();
    }
  };

  const showIosHint = !standalone && isIos() && !dismissed;
  const showChromeInstall = !standalone && deferredPrompt && !dismissed;

  if (!showIosHint && !showChromeInstall) return null;

  const bottomStyle = {
    bottom: `calc(${3.5 + stackOffset * 4.25}rem + env(safe-area-inset-bottom, 0px))`,
  };

  return (
    <section
      className="fixed inset-x-0 z-[149] px-4 pointer-events-none"
      style={bottomStyle}
      role="region"
      aria-label="Install app"
    >
      <section className="pointer-events-auto w-full max-w-lg mx-auto flex items-stretch gap-2 animate-fade-up">
        <button
          type="button"
          onClick={showChromeInstall ? install : dismiss}
          className="flex-1 flex items-center gap-3 rounded-2xl px-4 py-3.5 text-left border border-glassBorder bg-cardBg shadow-lg active:scale-[0.99] transition-transform min-w-0"
        >
          {showChromeInstall ? (
            <Download size={20} className="text-accent shrink-0" strokeWidth={2.25} />
          ) : (
            <Share size={20} className="text-accent shrink-0" strokeWidth={2.25} />
          )}
          <span className="min-w-0">
            <span className="block text-sm font-bold text-textMain">Install Capital Compass</span>
            <span className="block text-xs text-textMuted font-medium mt-0.5">
              {showChromeInstall
                ? 'Add to your home screen for the full app experience'
                : 'Tap Share, then “Add to Home Screen” in Safari'}
            </span>
          </span>
        </button>
        <button
          type="button"
          onClick={dismiss}
          className="shrink-0 rounded-2xl px-3 border border-glassBorder bg-cardBg text-textMuted hover:text-textMain"
          aria-label="Dismiss install notice"
        >
          <X size={18} />
        </button>
      </section>
    </section>
  );
}
