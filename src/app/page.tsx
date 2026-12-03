'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowDown, Menu, X } from 'lucide-react';
import { APP_VERSION } from '@/lib/version';
import { PublicThemeToggle } from '@/components/PublicThemeToggle';
import { LanguageToggle } from '@/components/LanguageToggle';
import { BrandMark } from '@/components/BrandMark';
import {
  LandingFaqAccordion,
  RencangColophonSection,
  StudioShowcaseStage,
  WhySpecCompactSection,
} from '@/components/landing/LandingSections';
import { useLocale } from '@/lib/i18n/LocaleProvider';

export default function LandingPage() {
  const { t } = useLocale();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  return (
    <div className="rr-atelier min-h-screen bg-canvas text-ink">
      <header className="sticky top-0 z-30 border-b border-line bg-canvas/88 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1160px] items-center justify-between gap-4 px-4 sm:h-[72px] sm:px-6 lg:px-10">
          <Link href="/" className="flex min-h-11 min-w-0 items-center gap-2.5 text-ink">
            <BrandMark size={26} />
            <span className="truncate text-[15px] font-semibold tracking-tight">
              Rencang-Rancang
            </span>
          </Link>

          <nav
            aria-label={t('Navigasi utama', 'Primary navigation')}
            className="hidden items-center gap-1 md:flex"
          >
            <a
              href="#studio-stage"
              className="inline-flex min-h-11 items-center px-3 text-[15px] font-medium text-ink-2 transition-colors hover:text-ink"
            >
              Studio
            </a>
            <a
              href="#kenapa-spek"
              className="inline-flex min-h-11 items-center px-3 text-[15px] font-medium text-ink-2 transition-colors hover:text-ink"
            >
              {t('Perbandingan', 'Comparison')}
            </a>
            <a
              href="#pertanyaan"
              className="inline-flex min-h-11 items-center px-3 text-[15px] font-medium text-ink-2 transition-colors hover:text-ink"
            >
              {t('Pertanyaan', 'Questions')}
            </a>
            <Link
              href="/docs"
              className="inline-flex min-h-11 items-center px-3 text-[15px] font-medium text-ink-2 transition-colors hover:text-ink"
            >
              {t('Dokumentasi', 'Docs')}
            </Link>
          </nav>

          <div className="hidden shrink-0 items-center gap-2.5 md:flex">
            <Link
              href="/login"
              className="inline-flex min-h-11 items-center px-3 text-[15px] font-medium text-ink-2 transition-colors hover:text-ink"
            >
              {t('Masuk', 'Sign in')}
            </Link>
            <Link
              href="/register"
              className="rr-btn rr-cta-primary inline-flex min-h-10 items-center justify-center rounded-full bg-accent px-5 text-sm font-medium text-white hover:bg-accent-hover"
            >
              {t('Mulai merancang', 'Start designing')}
            </Link>
            <LanguageToggle />
            <PublicThemeToggle />
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-expanded={mobileMenuOpen}
            aria-controls="landing-mobile-menu"
            aria-label={t('Buka menu navigasi', 'Open navigation menu')}
            className="rr-btn inline-flex min-h-11 items-center gap-2 rounded-lg border border-line-strong bg-surface px-3.5 text-sm font-medium text-ink hover:bg-subtle md:hidden"
          >
            <Menu className="h-4 w-4" aria-hidden="true" />
            <span>Menu</span>
          </button>
        </div>
      </header>

      {mobileMenuOpen && (
        <div
          id="landing-mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label={t('Menu navigasi', 'Navigation menu')}
          className="fixed inset-0 z-50 flex flex-col bg-canvas p-6 md:hidden"
        >
          <div className="flex h-12 items-center justify-between">
            <Link
              href="/"
              onClick={() => setMobileMenuOpen(false)}
              className="flex min-h-11 items-center gap-2.5 text-ink"
            >
              <BrandMark size={26} />
              <span className="text-[15px] font-semibold tracking-tight">Rencang-Rancang</span>
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label={t('Tutup menu navigasi', 'Close navigation menu')}
              className="rr-btn inline-flex h-11 w-11 items-center justify-center rounded-lg border border-line-strong bg-surface text-ink"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <nav
            aria-label={t('Navigasi seluler', 'Mobile navigation')}
            className="mt-6 flex flex-1 flex-col divide-y divide-line border-y border-line"
          >
            <a
              href="#studio-stage"
              onClick={() => setMobileMenuOpen(false)}
              className="flex min-h-13 items-center text-base font-medium text-ink"
            >
              Studio
            </a>
            <a
              href="#kenapa-spek"
              onClick={() => setMobileMenuOpen(false)}
              className="flex min-h-13 items-center text-base font-medium text-ink"
            >
              {t('Perbandingan', 'Comparison')}
            </a>
            <a
              href="#pertanyaan"
              onClick={() => setMobileMenuOpen(false)}
              className="flex min-h-13 items-center text-base font-medium text-ink"
            >
              {t('Pertanyaan umum', 'Common questions')}
            </a>
            <Link
              href="/docs"
              onClick={() => setMobileMenuOpen(false)}
              className="flex min-h-13 items-center text-base font-medium text-ink"
            >
              {t('Dokumentasi', 'Documentation')}
            </Link>
          </nav>

          <div className="mt-6 space-y-4">
            <div className="flex flex-col gap-3">
              <Link
                href="/register"
                onClick={() => setMobileMenuOpen(false)}
                className="rr-btn rr-cta-primary inline-flex min-h-12 w-full items-center justify-center rounded-lg bg-accent px-5 text-base font-medium text-white hover:bg-accent-hover"
              >
                {t('Mulai merancang', 'Start designing')}
              </Link>
              <Link
                href="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="rr-btn inline-flex min-h-12 w-full items-center justify-center rounded-lg border border-line-strong bg-surface px-5 text-base font-medium text-ink hover:bg-subtle"
              >
                {t('Masuk', 'Sign in')}
              </Link>
            </div>
            <div className="flex items-center justify-between pt-2">
              <LanguageToggle />
              <PublicThemeToggle />
            </div>
          </div>
        </div>
      )}

      <main id="main-content">
        {/* Centered generous editorial hero */}
        <section
          id="hero"
          aria-labelledby="landing-title"
          className="rr-atelier-hero-glow bg-canvas pb-10 pt-14 text-center sm:pb-14 sm:pt-20 lg:pb-16 lg:pt-24"
        >
          <div className="mx-auto w-full max-w-[920px] px-4 sm:px-6 lg:px-10">
            <h1
              id="landing-title"
              className="rr-enter font-editorial text-balance text-[clamp(3rem,6.5vw,5.4rem)] font-normal leading-[1.01] tracking-[-0.035em] text-ink"
            >
              {t('Rancang dulu,', 'Design first,')}
              <br />
              <em className="italic text-accent-ink">{t('baru ngoding.', 'code second.')}</em>
            </h1>

            <p className="rr-enter-1 mx-auto mt-5 max-w-[54ch] text-base leading-relaxed text-ink-2 sm:text-lg">
              {t(
                'Tulis satu ide aplikasi, jawab wawancara singkat, lalu bawa pulang enam dokumen spesifikasi yang saling terhubung untuk kamu kerjakan sendiri, bareng tim, atau langsung disuapkan ke agen AI.',
                'Write one app idea, answer a short guided interview, and leave with six cross-referenced specs ready for solo builds, teams, or AI coding agents.',
              )}
            </p>

            <div className="rr-enter-2 mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Link
                href="/register"
                className="rr-btn rr-cta-primary inline-flex min-h-12 w-full items-center justify-center rounded-full bg-accent px-7 text-base font-medium text-white hover:bg-accent-hover sm:w-auto"
              >
                {t('Mulai merancang', 'Start designing')}
              </Link>
              <a
                href="#studio-stage"
                className="inline-flex min-h-11 items-center justify-center gap-2 px-2 text-base font-medium text-ink underline decoration-line-strong underline-offset-4 transition-colors hover:decoration-accent"
              >
                <span>{t('Lihat isi Studio', 'See inside the Studio')}</span>
                <ArrowDown className="h-4 w-4 shrink-0" aria-hidden="true" />
              </a>
            </div>

            <p className="rr-enter-2 mt-7 text-[13.5px] text-ink-3">
              {t(
                'Gratis dicoba · 6 dokumen Markdown & Mermaid · Ekspor ZIP siap tempel',
                'Free to try · 6 Markdown & Mermaid docs · Copy-ready ZIP bundle',
              )}
            </p>
          </div>
        </section>

        <StudioShowcaseStage />
        <WhySpecCompactSection />
        <RencangColophonSection />
        <LandingFaqAccordion />
      </main>

      <footer className="bg-inverse py-16 text-ink-inverse sm:py-20">
        <div className="mx-auto w-full max-w-[1160px] px-4 sm:px-6 lg:px-10">
          <div className="flex flex-col gap-6 border-b border-line-inverse pb-14 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-3">
              <h2 className="font-editorial max-w-[20ch] text-[clamp(2rem,3.4vw,3rem)] font-normal leading-[1.08] tracking-[-0.03em] text-ink-inverse">
                {t('Mulai dari satu kalimat idemu.', 'Start from a single sentence.')}
              </h2>
              <p className="max-w-[48ch] text-base leading-relaxed text-ink-inverse-2">
                {t(
                  'Susun PRD, arsitektur, skema basis data, kontrak API, dan daftar tugas yang sejalan sebelum menulis baris kode pertama.',
                  'Lock your PRD, architecture, database schema, API contracts, and task checklist before writing your first line of code.',
                )}
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href="/register"
                className="rr-btn rr-cta-primary inline-flex min-h-12 items-center justify-center rounded-full bg-accent px-7 text-base font-medium text-white hover:bg-accent-hover"
              >
                {t('Mulai merancang', 'Start designing')}
              </Link>
              <Link
                href="/login"
                className="rr-btn inline-flex min-h-12 items-center justify-center rounded-full border border-line-inverse bg-inverse-surface px-7 text-base font-medium text-ink-inverse hover:border-ink-inverse-3"
              >
                {t('Masuk', 'Sign in')}
              </Link>
            </div>
          </div>

          <div className="flex flex-col gap-4 pt-8 text-[13.5px] text-ink-inverse-3 sm:flex-row sm:items-center sm:justify-between">
            <span className="inline-flex items-center gap-2.5">
              <BrandMark size={20} />
              <span className="font-medium text-ink-inverse">Rencang-Rancang</span>
              <span>· 2026 · {APP_VERSION}</span>
            </span>
            <nav
              aria-label={t('Navigasi bawah', 'Footer navigation')}
              className="flex flex-wrap items-center gap-x-6 gap-y-2"
            >
              <Link
                href="/docs"
                className="inline-flex min-h-11 items-center transition-colors hover:text-ink-inverse"
              >
                {t('Dokumentasi', 'Documentation')}
              </Link>
              <Link
                href="/privacy"
                className="inline-flex min-h-11 items-center transition-colors hover:text-ink-inverse"
              >
                {t('Kebijakan Privasi', 'Privacy Policy')}
              </Link>
              <Link
                href="/terms"
                className="inline-flex min-h-11 items-center transition-colors hover:text-ink-inverse"
              >
                {t('Ketentuan Layanan', 'Terms of Service')}
              </Link>
            </nav>
          </div>
        </div>
      </footer>
    </div>
  );
}
