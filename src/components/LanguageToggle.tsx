'use client';

import { Languages } from 'lucide-react';
import { useLocale } from '@/lib/i18n/LocaleProvider';
import { cn } from '@/lib/cn';

/**
 * Global UI language toggle (ID | EN, default ID) for AppShell and public pages (v0.2.8).
 */
export function LanguageToggle({ className }: { className?: string }) {
  const { locale, setLocale } = useLocale();
  return (
    <div
      role="group"
      aria-label={locale === 'en' ? 'Interface language' : 'Bahasa antarmuka'}
      className={cn(
        'inline-flex min-h-10 items-center gap-0.5 rounded-lg border border-line bg-surface/85 p-1 font-mono text-[12.5px]',
        className,
      )}
    >
      <button
        type="button"
        aria-pressed={locale === 'id'}
        onClick={() => setLocale('id')}
        className={cn(
          'inline-flex min-h-8 min-w-9 cursor-pointer items-center justify-center rounded-md px-2 text-[12.5px] font-medium transition-colors',
          'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus',
          locale === 'id' ? 'bg-accent-soft text-accent-ink' : 'text-ink-3 hover:text-ink',
        )}
      >
        ID
      </button>
      <button
        type="button"
        aria-pressed={locale === 'en'}
        onClick={() => setLocale('en')}
        className={cn(
          'inline-flex min-h-8 min-w-9 cursor-pointer items-center justify-center rounded-md px-2 text-[12.5px] font-medium transition-colors',
          'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus',
          locale === 'en' ? 'bg-accent-soft text-accent-ink' : 'text-ink-3 hover:text-ink',
        )}
      >
        EN
      </button>
    </div>
  );
}

/**
 * Selector for AI-generated document and interview language (Indonesian or English).
 */
export function AiOutputLangPicker({
  compact = false,
  showLabel = !compact,
  className,
}: {
  compact?: boolean;
  showLabel?: boolean;
  className?: string;
}) {
  const { outputLang, setOutputLang, t } = useLocale();
  const helperText = t(
    'Menentukan bahasa pertanyaan wawancara & seluruh 6 dokumen spesifikasi yang dihasilkan AI (bukan bahasa menu aplikasi).',
    'Sets the language used by AI for interview questions and all 6 generated specification documents (separate from the UI language).',
  );
  return (
    <div
      title={helperText}
      className={cn('inline-flex flex-wrap items-center gap-2', className)}
    >
      {showLabel && (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-2">
          <Languages className="h-3.5 w-3.5 text-ink-3" aria-hidden="true" />
          <span>{t('Bahasa hasil dokumen:', 'Output doc language:')}</span>
        </span>
      )}
      <div
        role="group"
        aria-label={t('Bahasa output dokumen AI', 'AI generated document language')}
        className="inline-flex items-center rounded-xl border border-line bg-sidebar/80 p-0.5 text-[11.5px]"
      >
        <button
          type="button"
          aria-pressed={outputLang === 'id'}
          onClick={() => setOutputLang('id')}
          className={cn(
            'min-h-8 cursor-pointer rounded-lg px-2.5 font-medium transition-colors',
            'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus',
            outputLang === 'id' ? 'bg-surface text-ink shadow-xs' : 'text-ink-3 hover:text-ink',
          )}
        >
          {compact ? 'ID' : 'Indonesia'}
        </button>
        <button
          type="button"
          aria-pressed={outputLang === 'en'}
          onClick={() => setOutputLang('en')}
          className={cn(
            'min-h-8 cursor-pointer rounded-lg px-2.5 font-medium transition-colors',
            'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus',
            outputLang === 'en' ? 'bg-surface text-ink shadow-xs' : 'text-ink-3 hover:text-ink',
          )}
        >
          {compact ? 'EN' : 'English'}
        </button>
      </div>
    </div>
  );
}
