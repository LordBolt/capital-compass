import { useEffect, useState } from 'react';

const STORAGE_KEY = 'cc-private';

export function usePrivateMode() {
  const [isPrivate, setIsPrivate] = useState(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem(STORAGE_KEY) === '1';
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, isPrivate ? '1' : '0');
  }, [isPrivate]);

  const togglePrivate = () => setIsPrivate((p) => !p);

  return { isPrivate, togglePrivate };
}
