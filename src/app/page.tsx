'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowDown, Menu, Pause, Play, X } from 'lucide-react';
import { APP_VERSION } from '@/lib/version';
import { PublicThemeToggle } from '@/components/PublicThemeToggle';
import { LanguageToggle } from '@/components/LanguageToggle';
import { BrandMark } from '@/components/BrandMark';
import {
  LandingFaqSection,
  SixDocumentsShowcase,
  WhySpecFirstSection,
} from '@/components/landing/LandingSections';
import { useLocale } from '@/lib/i18n/LocaleProvider';
import { cn } from '@/lib/cn';

const STAGE_INDEX: Record<string, number> = {
  prd: 0,
  architecture: 1,
  database: 2,
  api: 3,
  tasks: 4,
  memory: 5,
};

export default function LandingPage() {
  const { t } = useLocale();
  const [activeStage, setActiveStage] = useState(0);
  const [tracePaused, setTracePaused] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  function jumpToStage(stageId: string) {
    const idx = STAGE_INDEX[stageId];
    if (idx !== undefined) setActiveStage(idx);
    const section = document.getElementById('enam-dokumen');
    section?.scrollIntoView({ behavior: 'auto', block: 'start' });
    const tab = document.getElementById(`stage-tab-${stageId}`);
    tab?.focus({ preventScroll: true });
  }

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <header className="sticky top-0 z-30 border-b border-line bg-canvas">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-4 px-6 sm:h-[72px] lg:px-10">
          <Link href="/" className="flex min-h-11 min-w-0 items-center gap-2.5 text-ink">
            <BrandMark size={26} />
            <span className="truncate text-[15px] font-semibold tracking-tight">Rencang-Rancang</span>
          </Link>

          <nav
            aria-label={t('Navigasi utama', 'Primary navigation')}
            className="hidden md:flex items-center gap-1"
          >
            <a
              href="#enam-dokumen"
              className="inline-flex min-h-11 items-center px-3 text-[15px] font-medium text-ink-2 transition-colors hover:text-ink"
            >
              {t('Dokumen', 'Documents')}
            </a>
            <a
              href="#alur-spesifikasi"
              className="inline-flex min-h-11 items-center px-3 text-[15px] font-medium text-ink-2 transition-colors hover:text-ink"
            >
              {t('Alur', 'Workflow')}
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

          <div className="hidden md:flex shrink-0 items-center gap-2.5">
            <Link
              href="/login"
              className="inline-flex min-h-11 items-center px-3 text-[15px] font-medium text-ink-2 transition-colors hover:text-ink"
            >
              {t('Masuk', 'Sign in')}
            </Link>
            <Link
              href="/register"
              className="rr-btn inline-flex min-h-11 items-center justify-center rounded-lg bg-accent px-4 text-sm font-medium text-white hover:bg-accent-hover"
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
            className="mt-6 flex flex-1 flex-col divide-y divide-line border-t border-b border-line"
          >
            <a
              href="#enam-dokumen"
              onClick={() => setMobileMenuOpen(false)}
              className="flex min-h-13 items-center text-base font-medium text-ink"
            >
              {t('Enam dokumen', 'Six documents')}
            </a>
            <a
              href="#alur-spesifikasi"
              onClick={() => setMobileMenuOpen(false)}
              className="flex min-h-13 items-center text-base font-medium text-ink"
            >
              {t('Alur spesifikasi', 'Specification flow')}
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
                className="rr-btn inline-flex min-h-12 w-full items-center justify-center rounded-lg bg-accent px-5 text-base font-medium text-white hover:bg-accent-hover"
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
        {/* Screen 1: Full-screen hero */}
        <section
          id="hero"
          aria-labelledby="landing-title"
          className="flex min-h-[calc(100svh-4.5rem)] items-center bg-canvas py-12 lg:py-16"
        >
          <div className="mx-auto w-full max-w-[1280px] px-6 lg:px-10">
            <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
              <div className="min-w-0 lg:col-span-6 rr-enter">
                <h1
                  id="landing-title"
                  className="max-w-[15ch] text-balance text-[clamp(2.35rem,4.4vw,4.15rem)] font-medium leading-[1.06] tracking-[-0.04em] text-ink"
                >
                  {t(
                    'Studio spesifikasi teknis dari satu ide aplikasi',
                    'Technical specs from one app idea',
                  )}
                </h1>
                <p className="mt-5 max-w-[48ch] text-base leading-relaxed text-ink-2 sm:text-lg rr-enter-1">
                  {t(
                    'Ceritakan aplikasi yang ingin kamu bangun. Rencang-Rancang menyusun enam dokumen yang saling terhubung untuk tim maupun agen AI.',
                    'Describe the app you want to build. Rencang-Rancang builds six cross-referenced documents for your team or AI coding agent.',
                  )}
                </p>
                <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5 rr-enter-2">
                  <Link
                    href="/register"
                    className="rr-btn inline-flex min-h-12 w-full items-center justify-center rounded-lg bg-accent px-6 text-base font-medium text-white hover:bg-accent-hover sm:w-auto"
                  >
                    {t('Mulai merancang', 'Start designing')}
                  </Link>
                  <a
                    href="#enam-dokumen"
                    className="inline-flex min-h-11 items-center justify-center gap-2 text-base font-medium text-ink underline decoration-line-strong underline-offset-4 transition-colors hover:decoration-accent sm:justify-start"
                  >
                    <span>{t('Lihat contoh dokumen', 'See example documents')}</span>
                    <ArrowDown className="size-4 shrink-0" aria-hidden="true" />
                  </a>
                </div>
                <p className="mt-8 flex flex-wrap gap-x-5 gap-y-2 border-t border-line pt-6 text-[13.5px] text-ink-2 rr-enter-2">
                  <span>{t('6 dokumen Markdown dan Mermaid', '6 Markdown and Mermaid documents')}</span>
                  <span aria-hidden="true">·</span>
                  <span>{t('Ekspor ZIP siap tempel', 'Copy-ready ZIP bundle')}</span>
                  <span aria-hidden="true">·</span>
                  <span>{t('Bahasa Indonesia dan Inggris', 'Indonesian and English output')}</span>
                </p>
              </div>

              <div className="min-w-0 lg:col-span-6 rr-enter-media">
                <div
                  data-diagram="spec-trace"
                  data-paused={tracePaused ? 'true' : 'false'}
                  role="region"
                  aria-label={t(
                    'Peta ketergantungan enam dokumen spesifikasi untuk kasir minimarket',
                    'Six-document specification dependency map for a retail POS example',
                  )}
                  className="rounded-xl border border-line-strong bg-surface p-5 sm:p-7"
                >
                  {/* Root PRD node */}
                  <button
                    type="button"
                    onClick={() => jumpToStage('prd')}
                    className={cn(
                      'rr-card-link w-full rounded-lg border p-4 text-left',
                      activeStage === 0
                        ? 'border-accent bg-accent-soft/60'
                        : 'border-line-strong bg-canvas hover:border-accent',
                    )}
                  >
                    <span className="block font-mono text-[13px] font-medium text-accent-ink">
                      01 PRD
                    </span>
                    <span className="mt-1 block text-base font-medium leading-snug text-ink">
                      {t(
                        'Stok berkurang saat penjualan berhasil',
                        'Deduct stock when a sale succeeds',
                      )}
                    </span>
                  </button>

                  {/* Branch connectors from 01 PRD to Architecture, Database, API */}
                  <svg
                    viewBox="0 0 600 40"
                    fill="none"
                    aria-hidden="true"
                    className="hidden h-10 w-full sm:block"
                  >
                    <path
                      d="M300 0 V18 M100 18 H500 M100 18 V40 M300 18 V40 M500 18 V40"
                      stroke="var(--border-strong)"
                      strokeWidth="1.5"
                    />
                    <path
                      d="M300 0 V18 H100 V40"
                      stroke="var(--accent)"
                      strokeWidth="2"
                      className="rr-trace-pulse-path"
                    />
                    <path
                      d="M300 0 V40"
                      stroke="var(--accent)"
                      strokeWidth="2"
                      className="rr-trace-pulse-path"
                    />
                    <path
                      d="M300 0 V18 H500 V40"
                      stroke="var(--accent)"
                      strokeWidth="2"
                      className="rr-trace-pulse-path"
                    />
                  </svg>

                  {/* Middle row: 02 Architecture, 03 Database, 04 API */}
                  <div className="mt-2.5 grid gap-2.5 sm:mt-0 sm:grid-cols-3">
                    {[
                      {
                        id: 'architecture',
                        idx: 1,
                        code: '02',
                        label: t('Arsitektur', 'Architecture'),
                        detail: t('Satu transaksi DB', 'Single DB tx'),
                        mono: false,
                      },
                      {
                        id: 'database',
                        idx: 2,
                        code: '03',
                        label: 'Database',
                        detail: 'stock_movements',
                        mono: true,
                      },
                      {
                        id: 'api',
                        idx: 3,
                        code: '04',
                        label: 'API',
                        detail: 'POST /v1/sales',
                        mono: true,
                      },
                    ].map((node) => (
                      <button
                        key={node.id}
                        type="button"
                        onClick={() => jumpToStage(node.id)}
                        className={cn(
                          'rr-card-link flex min-h-16 flex-col justify-between rounded-lg border p-3.5 text-left',
                          activeStage === node.idx
                            ? 'border-accent bg-accent-soft/60'
                            : 'border-line-strong bg-canvas hover:border-accent',
                        )}
                      >
                        <span className="font-mono text-[13px] font-medium text-ink-2">
                          {node.code} {node.label}
                        </span>
                        <span
                          className={cn(
                            'mt-1.5 block truncate text-[13.5px] font-medium text-ink',
                            node.mono && 'font-mono text-[13px]',
                          )}
                        >
                          {node.detail}
                        </span>
                      </button>
                    ))}
                  </div>

                  {/* Converging connectors to Tasks & Memory */}
                  <svg
                    viewBox="0 0 600 36"
                    fill="none"
                    aria-hidden="true"
                    className="hidden h-9 w-full sm:block"
                  >
                    <path
                      d="M100 0 V14 H500 V0 M150 14 V36 M450 14 V36"
                      stroke="var(--border-strong)"
                      strokeWidth="1.5"
                    />
                    <path
                      d="M300 0 V14 H150 V36"
                      stroke="var(--accent)"
                      strokeWidth="2"
                      className="rr-trace-pulse-path"
                    />
                    <path
                      d="M300 0 V14 H450 V36"
                      stroke="var(--accent)"
                      strokeWidth="2"
                      className="rr-trace-pulse-path"
                    />
                  </svg>

                  {/* Bottom row: 05 Tasks, 06 Memory */}
                  <div className="mt-2.5 grid gap-2.5 sm:mt-0 sm:grid-cols-2">
                    {[
                      {
                        id: 'tasks',
                        idx: 4,
                        code: '05',
                        label: t('Tugas', 'Tasks'),
                        detail: t('T-02 Uji transaksi ganda', 'T-02 Idempotency test'),
                      },
                      {
                        id: 'memory',
                        idx: 5,
                        code: '06',
                        label: t('Memori', 'Memory'),
                        detail: t('Harga integer rupiah', 'Integer currency units'),
                      },
                    ].map((node) => (
                      <button
                        key={node.id}
                        type="button"
                        onClick={() => jumpToStage(node.id)}
                        className={cn(
                          'rr-card-link flex min-h-16 flex-col justify-between rounded-lg border p-3.5 text-left',
                          activeStage === node.idx
                            ? 'border-accent bg-accent-soft/60'
                            : 'border-line-strong bg-canvas hover:border-accent',
                        )}
                      >
                        <span className="font-mono text-[13px] font-medium text-ink-2">
                          {node.code} {node.label}
                        </span>
                        <span className="mt-1.5 block text-[13.5px] font-medium text-ink">
                          {node.detail}
                        </span>
                      </button>
                    ))}
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-3 pt-1">
                    <span className="text-[13px] text-ink-2">
                      {t(
                        'Klik dokumen untuk memeriksa cuplikan di bawah.',
                        'Select any document to inspect its snippet below.',
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={() => setTracePaused((p) => !p)}
                      aria-pressed={tracePaused}
                      aria-label={
                        tracePaused
                          ? t('Putar animasi alur', 'Play flow animation')
                          : t('Jeda animasi alur', 'Pause flow animation')
                      }
                      className="rr-btn hidden h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line-strong bg-canvas text-ink-2 hover:bg-subtle hover:text-ink sm:inline-flex"
                    >
                      {tracePaused ? (
                        <Play className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Pause className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Screen 2: Six connected documents showcase */}
        <SixDocumentsShowcase activeIndex={activeStage} onSelectIndex={setActiveStage} />

        {/* Screen 3: Dark-band comparison + Studio naming */}
        <WhySpecFirstSection />

        {/* Screen 4: Open ruled questions */}
        <LandingFaqSection />
      </main>

      {/* Screen 5: Unified close + directory footer */}
      <footer className="bg-inverse py-16 text-ink-inverse sm:py-20">
        <div className="mx-auto w-full max-w-[1280px] px-6 lg:px-10">
          <div className="flex flex-col gap-6 border-b border-line-inverse pb-14 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-3">
              <h2 className="max-w-[20ch] text-[clamp(1.85rem,3.2vw,2.75rem)] font-medium leading-[1.12] tracking-[-0.03em] text-ink-inverse">
                {t(
                  'Mulai spesifikasi dari satu kalimat',
                  'Start your spec from one sentence',
                )}
              </h2>
              <p className="max-w-[48ch] text-base leading-relaxed text-ink-inverse-2">
                {t(
                  'Tulis ide aplikasimu di Studio, jawab beberapa pertanyaan penting, lalu unduh enam dokumen siap pakai.',
                  'Describe your app idea in Studio, answer key scoping questions, and export six ready-to-use documents.',
                )}
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href="/register"
                className="rr-btn inline-flex min-h-12 items-center justify-center rounded-lg bg-accent px-6 text-base font-medium text-white hover:bg-accent-hover"
              >
                {t('Mulai merancang', 'Start designing')}
              </Link>
              <Link
                href="/login"
                className="rr-btn inline-flex min-h-12 items-center justify-center rounded-lg border border-line-inverse bg-inverse-surface px-6 text-base font-medium text-ink-inverse hover:border-ink-inverse-3"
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
