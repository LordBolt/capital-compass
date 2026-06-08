import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';

const BackStackContext = createContext(null);

export function BackStackProvider({ children }) {
  const stackRef = useRef([]);
  const suppressPopRef = useRef(false);
  const [phoneBackEnabled, setPhoneBackEnabled] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(pointer: coarse)');
    const sync = () => setPhoneBackEnabled(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (!phoneBackEnabled) return undefined;

    const onPopState = () => {
      if (suppressPopRef.current) {
        suppressPopRef.current = false;
        return;
      }
      const handler = stackRef.current.pop();
      handler?.();
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [phoneBackEnabled]);

  const register = useCallback(
    (closeHandler) => {
      if (!phoneBackEnabled) return () => {};

      stackRef.current.push(closeHandler);
      window.history.pushState({ ccBack: stackRef.current.length }, '');

      return () => {
        const idx = stackRef.current.lastIndexOf(closeHandler);
        if (idx === -1) return;
        const wasTop = idx === stackRef.current.length - 1;
        stackRef.current.splice(idx, 1);
        if (wasTop && window.history.state?.ccBack != null) {
          suppressPopRef.current = true;
          window.history.back();
        }
      };
    },
    [phoneBackEnabled],
  );

  const notifyManualClose = useCallback(() => {
    if (!phoneBackEnabled || stackRef.current.length === 0) return;

    stackRef.current.pop();
    if (window.history.state?.ccBack != null) {
      suppressPopRef.current = true;
      window.history.back();
    }
  }, [phoneBackEnabled]);

  const value = { register, notifyManualClose, phoneBackEnabled };

  return <BackStackContext.Provider value={value}>{children}</BackStackContext.Provider>;
}

export function useRegisterBackClose(isOpen, onClose) {
  const ctx = useContext(BackStackContext);

  useEffect(() => {
    if (!ctx || !isOpen) return undefined;
    return ctx.register(onClose);
  }, [ctx, isOpen, onClose]);
}

export function useBackManualClose() {
  const ctx = useContext(BackStackContext);
  return ctx?.notifyManualClose ?? (() => {});
}

/** Pop back-stack history then run onClose. Use when closing outside ModalShell (save, confirm, etc.). */
export function useBackAwareClose(onClose) {
  const notifyManualClose = useBackManualClose();
  return useCallback(() => {
    notifyManualClose();
    onClose?.();
  }, [notifyManualClose, onClose]);
}
