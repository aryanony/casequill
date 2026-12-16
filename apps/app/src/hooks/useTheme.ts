import { useEffect, useState } from 'react';

export type CaseQuillTheme = 'ward' | 'paper' | 'dark';

const STORAGE_KEY = 'casequill_theme_v1';

export function useTheme() {
  const [theme, setTheme] = useState<CaseQuillTheme>(() => {
    if (typeof window === 'undefined') return 'ward';
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'ward' || saved === 'paper' || saved === 'dark') {
      return saved;
    }
    return 'ward';
  });

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('dark', 'theme-paper');
    if (theme === 'dark') {
      root.classList.add('dark');
    } else if (theme === 'paper') {
      root.classList.add('theme-paper');
    }
    window.localStorage.setItem(STORAGE_KEY, theme);
  }, [theme]);

  return { theme, setTheme };
}
