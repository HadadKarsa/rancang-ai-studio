'use client';

import Link from 'next/link';
import { BrandMark } from '@/components/BrandMark';
import { LanguageToggle } from '@/components/LanguageToggle';
import { PublicThemeToggle } from '@/components/PublicThemeToggle';
import { useLocale } from '@/lib/i18n/LocaleProvider';
import { APP_VERSION } from '@/lib/version';

export function PublicDocsShell({
  children,
  sectionLabel = 'docs',
}: {
  children: React.ReactNode;
  sectionLabel?: string;
}) {
  const { t } = useLocale();

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col">
      <header className="sticky top-0 z-20 border-b border-line bg-canvas">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:gap-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex min-h-11 min-w-0 items-center gap-2 text-ink sm:gap-2.5">
            <BrandMark size={26} />
            <span className="flex min-w-0 items-baseline gap-2">
              <span className="truncate text-[13.5px] font-semibold tracking-tight sm:text-[15px]">Rencang-Rancang</span>
              <span className="hidden sm:inline font-mono text-xs text-ink-3">{sectionLabel}</span>
            </span>
          </Link>

          <nav aria-label={t('Navigasi publik', 'Public navigation')} className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            <Link
              href="/"
              className="hidden sm:inline-flex min-h-11 items-center px-2.5 text-sm text-ink-2 transition-colors hover:text-ink"
            >
              {t('Beranda', 'Home')}
            </Link>
            <Link
              href="/login"
              className="rr-btn inline-flex min-h-11 items-center rounded-lg border border-line-strong bg-surface px-3 text-xs font-medium text-ink transition-colors hover:bg-subtle sm:px-3.5 sm:text-sm"
            >
              {t('Masuk', 'Sign in')}
            </Link>
            <Link
              href="/register"
              className="rr-btn hidden sm:inline-flex min-h-11 items-center rounded-lg bg-accent px-3.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover"
            >
              {t('Daftar', 'Sign up')}
            </Link>
            <LanguageToggle />
            <PublicThemeToggle />
          </nav>
        </div>
      </header>

      <main id="main-content" className="flex-1">{children}</main>

      <footer className="border-t border-line py-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 font-mono text-[13px] text-ink-3 sm:px-6 lg:px-8">
          <span className="inline-flex items-center gap-2">
            <BrandMark size={18} />
            <span>Rencang-Rancang</span>
          </span>
          <nav aria-label="Footer" className="flex flex-wrap items-center gap-4">
            <Link href="/" className="hover:text-ink transition-colors">
              {t('Beranda', 'Home')}
            </Link>
            <Link href="/docs" className="hover:text-ink transition-colors">
              {t('Dokumentasi', 'Documentation')}
            </Link>
            <Link href="/privacy" className="hover:text-ink transition-colors">
              {t('Privasi', 'Privacy')}
            </Link>
            <Link href="/terms" className="hover:text-ink transition-colors">
              {t('Ketentuan', 'Terms')}
            </Link>
            <Link href="/login" className="hover:text-ink transition-colors">
              {t('Masuk', 'Sign in')}
            </Link>
            <span>{APP_VERSION}</span>
          </nav>
        </div>
      </footer>
    </div>
  );
}
