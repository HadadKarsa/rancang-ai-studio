'use client';

import { useState, type KeyboardEvent } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FileArchive,
  X,
} from 'lucide-react';
import { BrandMark } from '@/components/BrandMark';
import { useLocale } from '@/lib/i18n/LocaleProvider';
import { cn } from '@/lib/cn';

type DocId = 'prd' | 'architecture' | 'database' | 'api' | 'tasks' | 'memory';

interface StudioDocMeta {
  id: DocId;
  step: string;
  filename: string;
  label: string;
  badge: string;
  title: string;
  status: string;
  interviewNote: string;
}

export function StudioShowcaseStage() {
  const { t } = useLocale();
  const [activeIndex, setActiveIndex] = useState(0);
  const [zipOpen, setZipOpen] = useState(false);

  const docs: StudioDocMeta[] = [
    {
      id: 'prd',
      step: '01',
      filename: '01_PRD.md',
      label: t('Kebutuhan produk', 'Product requirements'),
      badge: 'v2',
      title: t('Dokumen Kebutuhan Produk', 'Product Requirements Document'),
      status: t('Terkunci', 'Locked'),
      interviewNote: t(
        'Hasil wawancara: "Fokus 1 cabang dulu, stok selalu cocok tiap ganti shift."',
        'Interview note: "Start with 1 branch, keep stock accurate on every shift handover."',
      ),
    },
    {
      id: 'architecture',
      step: '02',
      filename: '02_Architecture.md',
      label: t('Arsitektur & alur', 'Architecture & flow'),
      badge: 'Mermaid',
      title: t('Desain Sistem dan Alur Data', 'System Design and Data Flow'),
      status: t('Selaras dengan PRD', 'Synced with PRD'),
      interviewNote: t(
        'Hasil wawancara: "Kasir tetap harus jalan lancar walau internet toko sempat putus."',
        'Interview note: "Cashier checkout cannot double-charge when store Wi-Fi retries."',
      ),
    },
    {
      id: 'database',
      step: '03',
      filename: '03_Database.md',
      label: t('Skema & relasi', 'Schema & tables'),
      badge: t('4 tabel', '4 tables'),
      title: t('Skema Tabel dan Relasi Entitas', 'Table Schema and Entity Relations'),
      status: t('Selaras dengan PRD', 'Synced with PRD'),
      interviewNote: t(
        'Hasil wawancara: "Setiap barang keluar harus ada jejak siapa kasirnya dan alasannya."',
        'Interview note: "Every stock deduction must record who did it and why."',
      ),
    },
    {
      id: 'api',
      step: '04',
      filename: '04_API_Contracts.md',
      label: t('Kontrak endpoint', 'API contracts'),
      badge: 'REST',
      title: t('Kontrak Endpoint dan Kode Galat', 'Endpoint Contracts and Error Codes'),
      status: t('Selaras dengan DB', 'Synced with DB'),
      interviewNote: t(
        'Hasil wawancara: "Kalau stok di gudang kurang, kasir langsung lihat sisa unit yang tersedia."',
        'Interview note: "When stock runs short, return exact available units immediately."',
      ),
    },
    {
      id: 'tasks',
      step: '05',
      filename: '05_Task_Checklist.md',
      label: t('Urutan kerja', 'Build tasks'),
      badge: t('2 fase', '2 phases'),
      title: t('Rencana Eksekusi Bertahap', 'Phased Execution Checklist'),
      status: t('Siap dikerjakan', 'Build ready'),
      interviewNote: t(
        'Hasil wawancara: "Kerjakan skema dan transaksi aman dulu sebelum layar kasirnya."',
        'Interview note: "Lock database migrations and sale safety before building cashier UI."',
      ),
    },
    {
      id: 'memory',
      step: '06',
      filename: '06_Project_Memory.md',
      label: t('Memori agen AI', 'AI agent memory'),
      badge: t('Paket AI', 'AI pack'),
      title: t('Paket Konteks Lintas Sesi', 'Cross-Session Context Bundle'),
      status: t('Siap tempel', 'Copy ready'),
      interviewNote: t(
        'Hasil wawancara: "Pakai angka rupiah bulat tanpa koma agar hitungan kas tidak meleset."',
        'Interview note: "Store currency in integer minor units to prevent rounding drift."',
      ),
    },
  ];

  const zipFiles = [
    { name: '01_PRD.md', note: t('Batasan v1 & aturan bisnis', 'v1 bounds & business rules') },
    { name: '02_Architecture.md', note: t('Batas modul & alur transaksi', 'Module boundaries & flows') },
    { name: '03_Database.md', note: t('Skema tabel & indeks', 'Table schemas & indexes') },
    { name: '04_API_Contracts.md', note: t('Payload & kode galat', 'Payloads & error codes') },
    { name: '05_Task_Checklist.md', note: t('Urutan kerja & uji terima', 'Build order & checks') },
    { name: '06_Project_Memory.md', note: t('Invarian & glosarium proyek', 'Project invariants & terms') },
    { name: 'AGENT_INSTRUCTIONS.md', note: t('Urutan baca untuk agen AI', 'Reading order for AI agents') },
  ];

  const active = docs[activeIndex] ?? docs[0]!;

  function handleTabKeyDown(e: KeyboardEvent<HTMLButtonElement>, idx: number) {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      const next = (idx + 1) % docs.length;
      setActiveIndex(next);
      document.getElementById(`studio-tab-${docs[next]?.id}`)?.focus();
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = (idx - 1 + docs.length) % docs.length;
      setActiveIndex(prev);
      document.getElementById(`studio-tab-${docs[prev]?.id}`)?.focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      setActiveIndex(0);
      document.getElementById(`studio-tab-${docs[0]?.id}`)?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      const last = docs.length - 1;
      setActiveIndex(last);
      document.getElementById(`studio-tab-${docs[last]?.id}`)?.focus();
    }
  }

  return (
    <section
      id="studio-stage"
      aria-labelledby="studio-stage-heading"
      className="relative bg-canvas pb-16 pt-2 sm:pb-24 sm:pt-4 scroll-mt-20"
    >
      <h2 id="studio-stage-heading" className="sr-only">
        {t('Pratinjau Studio Rencang-Rancang', 'Rencang-Rancang Studio Preview')}
      </h2>

      <div className="relative mx-auto w-full max-w-[1160px] px-4 sm:px-6 lg:px-10">
        {/* Subtle drafting grid scoped strictly behind the showcase stage */}
        <div
          aria-hidden="true"
          className="rr-atelier-draft-grid pointer-events-none absolute -inset-x-4 -inset-y-6 hidden lg:block"
        />

        <div className="rr-stage-frame relative overflow-hidden rounded-3xl border border-line bg-surface">
          {/* Studio Top Chrome Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-sidebar/75 px-4 py-3 sm:px-6">
            <div className="flex min-w-0 items-center gap-2.5">
              <BrandMark size={18} />
              <span className="truncate font-mono text-[13px] font-medium text-ink">
                {t('Studio / Kasir Minimarket', 'Studio / Retail POS')}
              </span>
              <span className="rounded-md border border-line bg-surface px-2 py-0.5 text-[11.5px] font-medium text-ink-3">
                {t('Contoh proyek', 'Sample project')}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setZipOpen((prev) => !prev)}
              aria-expanded={zipOpen}
              aria-controls="studio-zip-drawer"
              className={cn(
                'rr-btn inline-flex min-h-9 items-center gap-2 rounded-full border px-3.5 text-[13px] font-medium transition-colors',
                zipOpen
                  ? 'border-accent bg-accent-soft text-accent-ink'
                  : 'border-line bg-surface text-ink hover:border-line-strong hover:bg-subtle',
              )}
            >
              <FileArchive className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{t('Paket ZIP · 7 berkas', 'ZIP Bundle · 7 files')}</span>
            </button>
          </div>

          {/* Inline ZIP Manifest Drawer */}
          {zipOpen && (
            <div
              id="studio-zip-drawer"
              className="border-b border-line bg-sidebar/45 px-4 py-4 sm:px-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
                <p className="text-[13.5px] font-medium text-ink">
                  {t(
                    'Isi bundel ekspor siap pakai untuk tim atau agen AI:',
                    'Ready-to-use export bundle for teams or AI coding agents:',
                  )}
                </p>
                <div className="flex items-center gap-3">
                  <Link
                    href="/register"
                    className="inline-flex items-center gap-1.5 text-[13px] font-medium text-accent-ink underline decoration-accent/40 underline-offset-4 hover:decoration-accent"
                  >
                    <span>{t('Buat proyekmu di Studio', 'Create your project in Studio')}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setZipOpen(false)}
                    aria-label={t('Tutup daftar berkas ZIP', 'Close ZIP file list')}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-line bg-surface text-ink-2 hover:text-ink"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {zipFiles.map((file) => (
                  <div
                    key={file.name}
                    className="rounded-lg border border-line bg-surface px-3 py-2"
                  >
                    <div className="truncate font-mono text-[12px] font-medium text-ink">
                      {file.name}
                    </div>
                    <div className="mt-0.5 truncate text-[12px] text-ink-3">{file.note}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Main Workspace Grid */}
          <div className="grid lg:grid-cols-[260px_1fr]">
            {/* Left File Rail / Horizontal Tab Strip on Mobile */}
            <div
              role="tablist"
              aria-label={t('Enam berkas spesifikasi proyek', 'Six project specification files')}
              className="flex gap-1.5 overflow-x-auto border-b border-line bg-sidebar/40 p-2.5 lg:flex-col lg:gap-1 lg:overflow-visible lg:border-b-0 lg:border-r lg:p-3"
            >
              {docs.map((doc, idx) => {
                const selected = idx === activeIndex;
                return (
                  <button
                    key={doc.id}
                    id={`studio-tab-${doc.id}`}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    aria-controls={`studio-panel-${doc.id}`}
                    tabIndex={selected ? 0 : -1}
                    onClick={() => setActiveIndex(idx)}
                    onKeyDown={(e) => handleTabKeyDown(e, idx)}
                    className={cn(
                      'rr-btn flex min-h-11 shrink-0 items-center justify-between gap-2.5 rounded-lg border px-3 py-2 text-left transition-colors lg:w-full',
                      selected
                        ? 'border-accent/45 bg-surface text-ink shadow-xs'
                        : 'border-transparent bg-transparent text-ink-2 hover:border-line hover:bg-surface/65 hover:text-ink',
                    )}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate font-mono text-[12.5px] font-semibold">
                          {doc.filename}
                        </span>
                      </div>
                      <span className="mt-0.5 hidden truncate text-[12px] text-ink-3 lg:block">
                        {doc.label}
                      </span>
                    </div>
                    <span
                      className={cn(
                        'shrink-0 rounded px-1.5 py-0.5 font-mono text-[11px]',
                        selected
                          ? 'bg-accent-soft text-accent-ink'
                          : 'bg-subtle/80 text-ink-3',
                      )}
                    >
                      {doc.badge}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Right Active Document Panel */}
            <div
              id={`studio-panel-${active.id}`}
              role="tabpanel"
              aria-labelledby={`studio-tab-${active.id}`}
              data-ui="doc-preview"
              className="flex min-w-0 flex-col bg-surface"
            >
              {/* Interview Origin Strip */}
              <div className="border-b border-line bg-canvas/70 px-5 py-3 text-[13px] text-ink-2 sm:px-7">
                {active.interviewNote}
              </div>

              {/* Document Header + Prev/Next */}
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line px-5 py-5 sm:px-7">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[12.5px] font-medium text-accent-ink">
                      {active.filename}
                    </span>
                    <span className="text-ink-3" aria-hidden="true">
                      ·
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-ready-soft px-2 py-0.5 text-[11.5px] font-medium text-ready-ink">
                      <Check className="h-3 w-3" aria-hidden="true" />
                      {active.status}
                    </span>
                  </div>
                  <h3 className="font-editorial text-2xl font-medium tracking-tight text-ink sm:text-[28px]">
                    {active.title}
                  </h3>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setActiveIndex((prev) => (prev - 1 + docs.length) % docs.length)
                    }
                    aria-label={t('Dokumen sebelumnya', 'Previous document')}
                    className="rr-btn inline-flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-canvas text-ink-2 hover:border-line-strong hover:text-ink"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveIndex((prev) => (prev + 1) % docs.length)}
                    aria-label={t('Dokumen berikutnya', 'Next document')}
                    className="rr-btn inline-flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-canvas text-ink-2 hover:border-line-strong hover:text-ink"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Tailored Document Body */}
              <div className="flex-1 p-5 sm:p-7">
                <DocVisualContent docId={active.id} />
              </div>
            </div>
          </div>
        </div>

        {/* Compact 3-Step Strip under the stage */}
        <div className="mt-8 grid gap-6 border-t border-line pt-7 sm:grid-cols-3">
          {[
            {
              step: '01',
              title: t('Cerita ide', 'Share your idea'),
              desc: t(
                'Tulis aplikasi yang ingin dibangun dengan bahasa sehari-hari.',
                'Describe the app you want to build in plain language.',
              ),
            },
            {
              step: '02',
              title: t('Wawancara terarah', 'Guided interview'),
              desc: t(
                'Studio menggali batas v1, alur penting, dan aturan data.',
                'The Studio clarifies v1 scope bounds, core flows, and data rules.',
              ),
            },
            {
              step: '03',
              title: t('Paket siap bangun', 'Build-ready bundle'),
              desc: t(
                'Unduh enam dokumen saling kunci plus panduan agen AI.',
                'Download six cross-referenced docs plus AI agent instructions.',
              ),
            },
          ].map((item) => (
            <div key={item.step} className="flex items-start gap-3.5">
              <span className="mt-0.5 font-mono text-[13px] font-medium text-accent-ink">
                {item.step}
              </span>
              <div className="min-w-0">
                <h3 className="text-[15px] font-semibold text-ink">{item.title}</h3>
                <p className="mt-1 text-[14px] leading-relaxed text-ink-2">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function DocVisualContent({ docId }: { docId: DocId }) {
  const { t } = useLocale();

  if (docId === 'prd') {
    return (
      <div className="space-y-5">
        <div className="rounded-xl border border-line bg-canvas/65 p-4">
          <div className="text-[12px] font-medium uppercase tracking-wider text-ink-3">
            {t('Tujuan utama', 'Core objective')}
          </div>
          <p className="mt-1.5 text-[15px] leading-relaxed text-ink">
            {t(
              'Menghilangkan selisih stok barang dan kas minimarket setiap kali pergantian shift kasir.',
              'Eliminate retail stock discrepancies and cash drawer variance at every shift handover.',
            )}
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-line bg-canvas/45 p-4">
            <div className="text-[12.5px] font-semibold text-ready-ink">
              {t('Masuk cakupan v1', 'Included in v1')}
            </div>
            <ul className="mt-2.5 space-y-2 text-[14px] text-ink">
              <li className="flex items-start gap-2">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-ready-ink" aria-hidden="true" />
                <span>
                  {t(
                    'Stok berkurang otomatis hanya saat penjualan sukses.',
                    'Deduct stock automatically only when a sale succeeds.',
                  )}
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-ready-ink" aria-hidden="true" />
                <span>
                  {t(
                    'Rekap kas awal dan kas akhir per shift kasir.',
                    'Opening and closing cash drawer ledger per shift.',
                  )}
                </span>
              </li>
            </ul>
          </div>

          <div className="rounded-xl border border-line bg-canvas/45 p-4">
            <div className="text-[12.5px] font-semibold text-ink-3">
              {t('Di luar cakupan v1', 'Out of scope (v1)')}
            </div>
            <ul className="mt-2.5 space-y-2 text-[14px] text-ink-2">
              <li>{t('Sinkronisasi multi-cabang gudang', 'Multi-branch warehouse sync')}</li>
              <li>{t('Poin loyalitas dan voucher pelanggan', 'Customer loyalty points and vouchers')}</li>
            </ul>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-line pt-4 text-[13.5px]">
          <span className="font-medium text-ink-2">{t('Target rilis:', 'Release target:')}</span>
          <span className="rounded-md bg-sidebar px-2.5 py-1 font-mono text-[12.5px] text-ink">
            {t('Checkout < 30 detik', 'Checkout < 30s')}
          </span>
          <span className="rounded-md bg-sidebar px-2.5 py-1 font-mono text-[12.5px] text-ink">
            {t('Selisih kas Rp0', 'Cash variance Rp0')}
          </span>
        </div>
      </div>
    );
  }

  if (docId === 'architecture') {
    return (
      <div className="space-y-5">
        <div className="rounded-xl border border-line bg-canvas/65 p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="text-[12px] font-medium uppercase tracking-wider text-ink-3">
              {t('Alur transaksi atomik', 'Atomic checkout flow')}
            </span>
            <span className="font-mono text-[11.5px] text-ink-3">Mermaid Flow</span>
          </div>
          <svg
            viewBox="0 0 640 112"
            fill="none"
            role="img"
            aria-label={t(
              'Diagram alur dari Kasir UI ke POST /v1/sales, transaksi basis data atomik, lalu buku stok dan kas',
              'Flow diagram from Cashier UI to POST /v1/sales, atomic DB transaction, then ledger and stock',
            )}
            className="h-auto w-full"
          >
            <rect
              x="4"
              y="26"
              width="126"
              height="60"
              rx="10"
              fill="var(--bg-surface)"
              stroke="var(--border-strong)"
              strokeWidth="1.5"
            />
            <text
              x="67"
              y="52"
              textAnchor="middle"
              fill="var(--ink-primary)"
              fontSize="13"
              fontWeight="600"
            >
              {t('Kasir UI', 'Cashier UI')}
            </text>
            <text
              x="67"
              y="70"
              textAnchor="middle"
              fill="var(--ink-muted)"
              fontSize="11"
              fontFamily="var(--font-mono)"
            >
              Scan SKU
            </text>

            <path d="M130 56 H166" stroke="var(--accent)" strokeWidth="1.75" />
            <polygon points="166,51 174,56 166,61" fill="var(--accent)" />

            <rect
              x="176"
              y="26"
              width="138"
              height="60"
              rx="10"
              fill="var(--accent-soft)"
              stroke="var(--accent)"
              strokeWidth="1.5"
            />
            <text
              x="245"
              y="52"
              textAnchor="middle"
              fill="var(--accent-ink)"
              fontSize="12.5"
              fontFamily="var(--font-mono)"
              fontWeight="600"
            >
              POST /v1/sales
            </text>
            <text
              x="245"
              y="70"
              textAnchor="middle"
              fill="var(--ink-secondary)"
              fontSize="11"
            >
              Idempotency-Key
            </text>

            <path d="M314 56 H350" stroke="var(--accent)" strokeWidth="1.75" />
            <polygon points="350,51 358,56 350,61" fill="var(--accent)" />

            <rect
              x="360"
              y="26"
              width="128"
              height="60"
              rx="10"
              fill="var(--bg-surface)"
              stroke="var(--border-strong)"
              strokeWidth="1.5"
            />
            <text
              x="424"
              y="52"
              textAnchor="middle"
              fill="var(--ink-primary)"
              fontSize="13"
              fontWeight="600"
            >
              Atomic DB Tx
            </text>
            <text
              x="424"
              y="70"
              textAnchor="middle"
              fill="var(--ink-muted)"
              fontSize="11"
            >
              {t('1 transaksi', 'Single tx')}
            </text>

            <path d="M488 56 H520" stroke="var(--status-ready)" strokeWidth="1.75" />
            <polygon points="520,51 528,56 520,61" fill="var(--status-ready)" />

            <rect
              x="530"
              y="26"
              width="106"
              height="60"
              rx="10"
              fill="var(--status-ready-soft)"
              stroke="var(--status-ready)"
              strokeWidth="1.5"
            />
            <text
              x="583"
              y="52"
              textAnchor="middle"
              fill="var(--status-ready-ink)"
              fontSize="12.5"
              fontWeight="600"
            >
              {t('Stok & Kas', 'Stock & Cash')}
            </text>
            <text
              x="583"
              y="70"
              textAnchor="middle"
              fill="var(--status-ready-ink)"
              fontSize="11"
            >
              {t('Tercatat', 'Committed')}
            </text>
          </svg>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-line bg-canvas/45 p-4 text-[14px]">
            <div className="font-mono text-[12px] font-medium text-accent-ink">
              idempotency_key
            </div>
            <p className="mt-1 text-ink-2">
              {t(
                'Setiap request checkout membawa kunci unik agar klik ulang saat koneksi putus tidak memotong stok dua kali.',
                'Every checkout sends a unique key so retries during Wi-Fi drops never deduct stock twice.',
              )}
            </p>
          </div>
          <div className="rounded-xl border border-line bg-canvas/45 p-4 text-[14px]">
            <div className="font-mono text-[12px] font-medium text-accent-ink">
              {t('transaksi_atomik', 'atomic_transaction')}
            </div>
            <p className="mt-1 text-ink-2">
              {t(
                'Potong stok dan catat kas masuk berada dalam satu transaksi DB yang gagal atau sukses bersama.',
                'Stock deduction and cash entry commit or roll back inside one database transaction.',
              )}
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (docId === 'database') {
    return (
      <div className="space-y-4">
        <div className="overflow-x-auto rounded-xl border border-line">
          <table className="w-full border-collapse text-left font-mono text-[12.5px]">
            <thead>
              <tr className="border-b border-line bg-sidebar/60 text-ink-2">
                <th className="px-4 py-2.5 font-medium">{t('Tabel', 'Table')}</th>
                <th className="px-4 py-2.5 font-medium">{t('Kolom kunci', 'Key columns')}</th>
                <th className="px-4 py-2.5 font-medium">{t('Aturan', 'Constraint')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line bg-surface">
              <tr>
                <td className="px-4 py-3 font-semibold text-accent-ink">sales</td>
                <td className="px-4 py-3 text-ink">id, shift_id, total_cents, idempotency_key</td>
                <td className="px-4 py-3 text-ink-2">UNIQUE(idempotency_key)</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold text-accent-ink">stock_movements</td>
                <td className="px-4 py-3 text-ink">id, sku_id, delta_qty, actor_id, ref_sale_id</td>
                <td className="px-4 py-3 text-ink-2">FK ref_sale_id -&gt; sales.id</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold text-accent-ink">shifts</td>
                <td className="px-4 py-3 text-ink">id, cashier_id, open_cash, close_cash</td>
                <td className="px-4 py-3 text-ink-2">CHECK(open_cash &gt;= 0)</td>
              </tr>
            </tbody>
          </table>
        </div>

        <p className="rounded-xl border border-line bg-canvas/55 px-4 py-3 text-[13.5px] text-ink-2">
          <strong className="font-medium text-ink">
            {t('Invarian data:', 'Data invariant:')}{' '}
          </strong>
          {t(
            'Saldo stok barang tidak disimpan sebagai angka lepas, melainkan dihitung dari buku besar stock_movements.',
            'Available SKU balance is never mutated directly; it derives from the stock_movements ledger.',
          )}
        </p>
      </div>
    );
  }

  if (docId === 'api') {
    return (
      <div className="space-y-4">
        <div className="rounded-xl border border-line bg-canvas/65 p-4 font-mono text-[12.5px]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded bg-accent px-2 py-0.5 text-[11px] font-semibold text-white">
              POST
            </span>
            <span className="font-semibold text-ink">/api/v1/sales</span>
          </div>
          <div className="mt-3 space-y-1 text-ink-2">
            <div>Header: Idempotency-Key: &lt;uuid&gt;</div>
            <div>Body: &#123; shiftId: string, items: [&#123; skuId, qty &#125;] &#125;</div>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-ready/40 bg-ready-soft/65 p-4 font-mono text-[12.5px]">
            <div className="font-semibold text-ready-ink">201 Created</div>
            <div className="mt-2 text-ink">
              &#123; saleId, receiptNo, change &#125;
            </div>
          </div>
          <div className="rounded-xl border border-danger/35 bg-danger-soft/75 p-4 font-mono text-[12.5px]">
            <div className="font-semibold text-danger-ink">409 OUT_OF_STOCK</div>
            <div className="mt-2 text-ink">
              &#123; skuId, availableQty &#125;
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (docId === 'tasks') {
    return (
      <div className="space-y-5">
        <div>
          <div className="text-[12px] font-medium uppercase tracking-wider text-ink-3">
            {t('Fase 1: Skema & Layanan', 'Phase 1: Schema & Core Service')}
          </div>
          <ul className="mt-2.5 divide-y divide-line rounded-xl border border-line bg-canvas/45">
            <li className="flex items-start gap-3 px-4 py-3 text-[14px]">
              <span className="rounded bg-sidebar px-2 py-0.5 font-mono text-[12px] font-medium text-accent-ink">
                T-01
              </span>
              <span className="text-ink">
                {t(
                  'Migrasi tabel products, shifts, sales, dan stock_movements.',
                  'Migrate products, shifts, sales, and stock_movements tables.',
                )}
              </span>
            </li>
            <li className="flex items-start gap-3 px-4 py-3 text-[14px]">
              <span className="rounded bg-sidebar px-2 py-0.5 font-mono text-[12px] font-medium text-accent-ink">
                T-02
              </span>
              <span className="text-ink">
                {t(
                  'Implementasi POST /api/v1/sales plus uji transaksi ganda (idempotency).',
                  'Implement POST /api/v1/sales with duplicate-submission tests.',
                )}
              </span>
            </li>
          </ul>
        </div>

        <div>
          <div className="text-[12px] font-medium uppercase tracking-wider text-ink-3">
            {t('Fase 2: Layar Kasir', 'Phase 2: Cashier UI')}
          </div>
          <ul className="mt-2.5 divide-y divide-line rounded-xl border border-line bg-canvas/45">
            <li className="flex items-start gap-3 px-4 py-3 text-[14px]">
              <span className="rounded bg-sidebar px-2 py-0.5 font-mono text-[12px] font-medium text-ink-2">
                T-03
              </span>
              <span className="text-ink">
                {t(
                  'Layar scan barcode dan cetak struk dengan alur checkout di bawah 30 detik.',
                  'Barcode scan screen and receipt print under 30 seconds.',
                )}
              </span>
            </li>
          </ul>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-line bg-canvas/65 p-4">
        <div className="text-[12px] font-medium uppercase tracking-wider text-ink-3">
          {t('Invarian terkunci', 'Locked invariants')}
        </div>
        <ul className="mt-2 space-y-1.5 text-[14px] text-ink">
          <li>
            {t(
              'Harga dan kas disimpan dalam integer rupiah tanpa tipe float.',
              'Store all prices and cash totals as integer minor units without floats.',
            )}
          </li>
          <li>
            {t(
              'Setiap penyesuaian stok wajib mencatat actor_id dan alasan.',
              'Every manual stock adjustment records actor_id and a reason.',
            )}
          </li>
        </ul>
      </div>

      <div className="rounded-xl border border-line bg-sidebar/55 p-4">
        <div className="text-[12px] font-medium uppercase tracking-wider text-ink-3">
          {t('Urutan baca agen AI', 'AI agent reading order')}
        </div>
        <div className="mt-2 overflow-x-auto font-mono text-[12.5px] font-medium text-accent-ink">
          06_Memory -&gt; 01_PRD -&gt; 03_DB -&gt; 04_API -&gt; 05_Tasks
        </div>
      </div>

      <div className="text-[13px] text-ink-2">
        <span className="font-medium text-ink">
          {t('Siap tempel ke: ', 'Copy-ready for: ')}
        </span>
        Cursor · Claude Code · Codex · Antigravity
      </div>
    </div>
  );
}

export function WhySpecCompactSection() {
  const { t } = useLocale();

  const rows = [
    {
      badTitle: t('Cakupan v1 melebar di tengah jalan', 'Scope drifts mid-build'),
      badCode: t(
        '"Sekalian tambah multi-cabang dan poin..."',
        '"Add multi-branch and loyalty points too..."',
      ),
      goodTitle: t('Batas v1 terkunci di PRD', 'v1 scope locked in PRD'),
      goodCode: t(
        '01_PRD.md · Kasir 1 cabang + kontrol shift',
        '01_PRD.md · Single-branch POS + shift ledger',
      ),
    },
    {
      badTitle: t('Skema DB dan API berbeda nama', 'Schema and API drift apart'),
      badCode: 'items.stock_count != POST /checkout { qty_used }',
      goodTitle: t('Satu kamus entitas lintas file', 'One naming contract across files'),
      goodCode: 'stock_movements -> POST /api/v1/sales',
    },
    {
      badTitle: t('Ganti sesi, aturan inti ikut lupa', 'Invariants vanish across sessions'),
      badCode: t(
        'Harga jadi float, audit stok terlewat',
        'Prices turn float, stock audit skipped',
      ),
      goodTitle: t('Konteks utuh di setiap sesi AI', 'Context intact across every AI session'),
      goodCode: t(
        '06_Project_Memory.md · Harga integer rupiah',
        '06_Project_Memory.md · Integer currency units',
      ),
    },
  ];

  return (
    <section
      id="kenapa-spek"
      aria-labelledby="kenapa-spek-heading"
      className="bg-sidebar py-16 sm:py-24 scroll-mt-20"
    >
      <div className="mx-auto w-full max-w-[1160px] px-4 sm:px-6 lg:px-10">
        <div className="max-w-[54ch]">
          <h2
            id="kenapa-spek-heading"
            className="font-editorial text-[clamp(2rem,3.6vw,3rem)] font-medium leading-[1.08] tracking-[-0.03em] text-ink"
          >
            {t('Satu kamus, bukan tebak-tebakan.', 'One contract, not guesswork.')}
          </h2>
          <p className="mt-3 text-base leading-relaxed text-ink-2">
            {t(
              'Perbedaan paling terasa saat kamu menulis spesifikasi dulu sebelum membuka editor kode.',
              'What changes the moment you settle specifications before opening your code editor.',
            )}
          </p>
        </div>

        <div
          data-ui="spec-compare"
          className="mt-10 grid gap-6 lg:grid-cols-2 lg:gap-8"
        >
          {/* Without specs */}
          <div className="rounded-3xl border border-line bg-canvas/85 p-6 sm:p-8">
            <h3 className="text-[13px] font-semibold uppercase tracking-wider text-ink-3">
              {t('Langsung ngoding atau prompting', 'Jumping straight into code or prompts')}
            </h3>
            <ul className="mt-5 divide-y divide-line border-t border-line">
              {rows.map((row) => (
                <li key={row.badTitle} className="py-4 first:pt-4 last:pb-0">
                  <div className="text-[15px] font-medium text-ink">{row.badTitle}</div>
                  <div className="mt-2 overflow-x-auto rounded-lg border border-line bg-surface px-3 py-2 font-mono text-[12.5px] text-ink-3 line-through decoration-danger/55">
                    {row.badCode}
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* With Rencang-Rancang */}
          <div className="rr-stage-frame rounded-3xl border border-accent/35 border-t-2 border-t-accent bg-surface p-6 sm:p-8">
            <h3 className="text-[13px] font-semibold uppercase tracking-wider text-accent-ink">
              {t('Lewat Rencang-Rancang', 'With Rencang-Rancang')}
            </h3>
            <ul className="mt-5 divide-y divide-line border-t border-line">
              {rows.map((row) => (
                <li key={row.goodTitle} className="py-4 first:pt-4 last:pb-0">
                  <div className="flex items-center gap-2 text-[15px] font-medium text-ink">
                    <Check className="h-4 w-4 shrink-0 text-ready-ink" aria-hidden="true" />
                    <span>{row.goodTitle}</span>
                  </div>
                  <div className="mt-2 overflow-x-auto rounded-lg border border-accent/25 bg-accent-soft/45 px-3 py-2 font-mono text-[12.5px] text-accent-ink">
                    {row.goodCode}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

export function RencangColophonSection() {
  const { t } = useLocale();

  return (
    <section
      id="di-balik-nama"
      aria-labelledby="di-balik-nama-heading"
      className="bg-inverse py-20 text-ink-inverse sm:py-28"
    >
      <div className="mx-auto w-full max-w-[1160px] px-4 sm:px-6 lg:px-10">
        <p className="font-mono text-[12.5px] uppercase tracking-[0.14em] text-ink-inverse-3">
          {t('Di balik nama', 'Behind the name')}
        </p>

        <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:items-end">
          <div className="grid gap-8 sm:grid-cols-2 sm:gap-10 lg:col-span-7">
            <div>
              <h2
                id="di-balik-nama-heading"
                className="font-editorial text-[clamp(2.85rem,5.8vw,4.85rem)] italic font-normal leading-[0.98] tracking-[-0.03em] text-accent-inverse"
              >
                rencang
              </h2>
              <p className="mt-3 text-[14px] font-medium text-ink-inverse-2">
                {t('Teman seperjalanan · Bahasa Jawa', 'Companion · Javanese')}
              </p>
            </div>

            <div className="border-t border-line-inverse pt-6 sm:border-l sm:border-t-0 sm:pl-10 sm:pt-0">
              <div className="font-editorial text-[clamp(2.85rem,5.8vw,4.85rem)] font-normal leading-[0.98] tracking-[-0.03em] text-ink-inverse">
                rancang
              </div>
              <p className="mt-3 text-[14px] font-medium text-ink-inverse-2">
                {t('Menyusun rencana · Bahasa Indonesia', 'To plan and design · Indonesian')}
              </p>
            </div>
          </div>

          <div className="lg:col-span-5">
            <p className="max-w-[46ch] text-base leading-relaxed text-ink-inverse-2 sm:text-[17px]">
              {t(
                'Ngoding sendirian atau bareng agen AI sering mentok bukan karena kurang jago, tapi karena rencananya belum matang. Rencang-Rancang hadir jadi teman mikir yang rapi sebelum baris kode pertama ditulis.',
                'Building solo or with AI agents rarely stalls from lack of skill. It stalls when decisions are still fuzzy. Rencang-Rancang works beside you as a steady thinking partner before the first line of code.',
              )}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

export function LandingFaqAccordion() {
  const { t } = useLocale();
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const faqs = [
    {
      q: t(
        'Apakah pengguna non-teknis bisa memakai Studio ini?',
        'Can non-programmers use this Studio?',
      ),
      a: t(
        'Bisa. Kamu cukup menuliskan ide aplikasi dengan bahasa sehari-hari, lalu wawancara Studio menggali alur dan batasan sebelum dokumen teknis ditulis agar tetap mudah dibaca dan dikoreksi.',
        'Yes. You describe your app idea in plain language, and the Studio interview clarifies flows and scope bounds before drafting readable technical specifications.',
      ),
    },
    {
      q: t(
        'Alat AI coding apa saja yang cocok menerima hasil ekspornya?',
        'Which AI coding agents work with the exported bundle?',
      ),
      a: t(
        'Paket ekspor berupa enam berkas Markdown terstruktur ditambah AGENT_INSTRUCTIONS.md. Berkas tersebut bisa langsung ditempel ke Cursor, Claude Code, Codex, atau Antigravity.',
        'The export includes six numbered Markdown files plus AGENT_INSTRUCTIONS.md. You can drop the bundle directly into Cursor, Claude Code, Codex, or Antigravity.',
      ),
    },
    {
      q: t(
        'Bagaimana jika kebutuhan berubah di tengah pengerjaan?',
        'What happens when requirements change mid-project?',
      ),
      a: t(
        'Kamu bisa menyunting atau menulis ulang dokumen hulu seperti PRD, lalu menyelaraskan dokumen hilir. Setiap perubahan tersimpan di riwayat versi sehingga revisi tetap terlacak.',
        'You can edit or regenerate an upstream document such as the PRD, then sync downstream specs. Every revision is kept in version history so changes remain auditable.',
      ),
    },
    {
      q: t(
        'Apa bedanya dengan meminta chat AI biasa membuatkan PRD?',
        'How does this differ from asking a general chat AI for a PRD?',
      ),
      a: t(
        'Keenam dokumen dibuat sebagai satu sistem yang saling merujuk: nama tabel di PRD sama dengan skema Database dan kontrak API, lengkap dengan diagram Mermaid, riwayat versi, dan paket ZIP.',
        'All six documents are generated as one cross-referenced system: table names in the PRD match the Database schema and API contracts, complete with Mermaid diagrams, version history, and ZIP export.',
      ),
    },
  ];

  return (
    <section
      id="pertanyaan"
      aria-labelledby="pertanyaan-heading"
      className="bg-canvas py-16 sm:py-24 scroll-mt-20"
    >
      <div className="mx-auto w-full max-w-[1160px] px-4 sm:px-6 lg:px-10">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="space-y-4 lg:col-span-4">
            <h2
              id="pertanyaan-heading"
              className="font-editorial text-[clamp(2rem,3.2vw,2.75rem)] font-medium leading-[1.1] tracking-[-0.03em] text-ink"
            >
              {t('Pertanyaan umum', 'Common questions')}
            </h2>
            <p className="text-base leading-relaxed text-ink-2">
              {t(
                'Ringkasan cara kerja Studio, ekspor spesifikasi, dan riwayat revisi.',
                'How the Studio works, bundle exports, and revision tracking.',
              )}
            </p>
            <Link
              href="/docs"
              className="inline-flex min-h-11 items-center text-base font-medium text-accent-ink underline decoration-accent/45 underline-offset-4 hover:decoration-accent"
            >
              {t('Baca panduan lengkap', 'Read full guide')}
            </Link>
          </div>

          <div className="lg:col-span-8">
            <div className="divide-y divide-line border-y border-line">
              {faqs.map((item, idx) => {
                const isOpen = openIndex === idx;
                return (
                  <div key={item.q}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={`faq-panel-${idx}`}
                      onClick={() => setOpenIndex(isOpen ? null : idx)}
                      className="flex min-h-14 w-full items-center justify-between gap-4 py-5 text-left text-[17px] font-medium text-ink transition-colors hover:text-accent-ink"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={cn(
                          'h-5 w-5 shrink-0 text-ink-3 transition-transform duration-150',
                          isOpen && 'rotate-180 text-accent-ink',
                        )}
                        aria-hidden="true"
                      />
                    </button>
                    {isOpen && (
                      <div
                        id={`faq-panel-${idx}`}
                        className="pb-5 pr-8 text-[15.5px] leading-relaxed text-ink-2"
                      >
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
