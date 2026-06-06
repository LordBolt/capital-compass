import { useEffect, useState } from 'react';
import { THEME_STORAGE_KEY } from '../constants';
import { darkColors, lightColors } from '../theme.js';

export function useTheme() {
  const [theme, setTheme] = useState(() => {
    if (typeof window === 'undefined') return 'dark';
    return localStorage.getItem(THEME_STORAGE_KEY) || 'dark';
  });

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('light', 'dark');
    root.classList.add(theme);
    localStorage.setItem(THEME_STORAGE_KEY, theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute(
        'content',
        theme === 'light' ? lightColors.bgDeep : darkColors.bgDeep,
      );
    }
    root.style.backgroundColor = theme === 'light' ? lightColors.bgDeep : darkColors.bgDeep;
  }, [theme]);

  const toggleTheme = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'));

  return { theme, toggleTheme, isDark: theme === 'dark' };
}
