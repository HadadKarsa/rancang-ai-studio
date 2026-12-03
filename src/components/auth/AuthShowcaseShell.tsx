'use client';

import Link from 'next/link';
import { PublicThemeToggle } from '@/components/PublicThemeToggle';
import { LanguageToggle } from '@/components/LanguageToggle';
import { BrandMark } from '@/components/BrandMark';
import { useLocale } from '@/lib/i18n/LocaleProvider';
import { APP_VERSION } from '@/lib/version';

export function AuthShowcaseShell({
  mode,
  title,
  subtitle,
  children,
}: {
  mode: 'login' | 'register';
  eyebrow?: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  const { t } = useLocale();

  return (
    <div className="rr-atelier-hero-glow flex min-h-dvh flex-col justify-between bg-canvas text-ink">
      <header className="mx-auto flex w-full max-w-[1120px] items-center justify-between gap-4 px-5 py-5 sm:px-8">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center gap-2.5 text-ink transition-colors hover:text-accent-ink"
        >
          <BrandMark size={28} />
          <span className="text-[15px] font-semibold tracking-tight">Rencang-Rancang</span>
        </Link>

        <div className="flex items-center gap-2">
          <nav
            aria-label={t('Pilih mode autentikasi', 'Select authentication mode')}
            className="hidden items-center rounded-xl border border-line bg-surface/80 p-0.5 text-xs sm:inline-flex"
          >
            <Link
              href="/login"
              aria-current={mode === 'login' ? 'page' : undefined}
              className={
                mode === 'login'
                  ? 'inline-flex min-h-8 items-center justify-center rounded-lg bg-accent-soft px-3 font-medium text-accent-ink'
                  : 'inline-flex min-h-8 items-center justify-center rounded-lg px-3 text-ink-2 transition-colors hover:text-ink'
              }
            >
              {t('Masuk', 'Sign in')}
            </Link>
            <Link
              href="/register"
              aria-current={mode === 'register' ? 'page' : undefined}
              className={
                mode === 'register'
                  ? 'inline-flex min-h-8 items-center justify-center rounded-lg bg-accent-soft px-3 font-medium text-accent-ink'
                  : 'inline-flex min-h-8 items-center justify-center rounded-lg px-3 text-ink-2 transition-colors hover:text-ink'
              }
            >
              {t('Daftar', 'Sign up')}
            </Link>
          </nav>
          <LanguageToggle />
          <PublicThemeToggle />
        </div>
      </header>

      <main
        id="main-content"
        className="mx-auto my-auto w-full max-w-[440px] px-4 py-6 sm:px-0"
      >
        <div className="rounded-3xl border border-line bg-surface p-7 shadow-panel sm:p-9">
          <div className="mb-7 space-y-2">
            <h1 className="font-editorial text-[28px] font-normal leading-tight tracking-[-0.025em] text-ink sm:text-[32px]">
              {title}
            </h1>
            <p className="text-sm leading-relaxed text-ink-2">{subtitle}</p>
          </div>

          {children}
        </div>
      </main>

      <footer className="mx-auto flex w-full max-w-[1120px] flex-wrap items-center justify-between gap-3 px-5 py-5 text-xs text-ink-3 sm:px-8">
        <span className="font-mono text-[11.5px]">Rencang-Rancang · {APP_VERSION}</span>
        <nav
          aria-label={t('Tautan bantuan', 'Support links')}
          className="flex flex-wrap items-center gap-x-5 gap-y-2"
        >
          <Link href="/docs" className="transition-colors hover:text-ink">
            {t('Dokumentasi', 'Docs')}
          </Link>
          <Link href="/privacy" className="transition-colors hover:text-ink">
            {t('Kebijakan Privasi', 'Privacy Policy')}
          </Link>
          <Link href="/terms" className="transition-colors hover:text-ink">
            {t('Ketentuan Layanan', 'Terms of Service')}
          </Link>
        </nav>
      </footer>
    </div>
  );
}
