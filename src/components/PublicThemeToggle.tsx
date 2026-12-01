'use client';

import { Sun, Moon } from 'lucide-react';
import { useTheme } from '@/components/ui';
import { useLocale } from '@/lib/i18n/LocaleProvider';

export function PublicThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const { t } = useLocale();
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={
        theme === 'dark'
          ? t('Beralih ke mode terang', 'Switch to light mode')
          : t('Beralih ke mode gelap', 'Switch to dark mode')
      }
      className="rr-btn inline-flex h-11 w-11 items-center justify-center rounded-lg border border-line-strong bg-surface text-ink-2 transition-colors hover:bg-subtle hover:text-ink"
    >
      {theme === 'dark' ? (
        <Sun className="h-4 w-4" aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4" aria-hidden="true" />
      )}
    </button>
  );
}
