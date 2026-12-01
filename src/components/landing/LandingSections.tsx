'use client';

import { useState, type KeyboardEvent } from 'react';
import Link from 'next/link';
import { useLocale } from '@/lib/i18n/LocaleProvider';
import { cn } from '@/lib/cn';

export interface StageSpec {
  id: string;
  step: string;
  tabTitle: string;
  tabSub: string;
  fullTitle: string;
  description: string;
  bullets: string[];
  filename: string;
  snippetLines: { kind: 'h1' | 'h2' | 'body' | 'code' | 'blank'; text: string }[];
}

export function SixDocumentsShowcase({
  activeIndex: controlledIndex,
  onSelectIndex,
}: {
  activeIndex?: number;
  onSelectIndex?: (idx: number) => void;
}) {
  const { t } = useLocale();
  const [internalIndex, setInternalIndex] = useState(0);
  const activeIndex = controlledIndex ?? internalIndex;
  const setActiveIndex = onSelectIndex ?? setInternalIndex;

  const stages: StageSpec[] = [
    {
      id: 'prd',
      step: '01 / 06',
      tabTitle: 'PRD',
      tabSub: t('Kebutuhan produk', 'Product requirements'),
      fullTitle: t('PRD: Dokumen Kebutuhan Produk', 'PRD: Product Requirements Document'),
      description: t(
        'Menetapkan masalah utama, pengguna, cakupan v1, dan aturan bisnis sebelum penulisan kode dimulai.',
        'Establishes the core problem, actors, v1 scope bounds, and business rules before coding starts.',
      ),
      bullets: [
        t('Aktor, peran, dan batas cakupan v1', 'Actors, roles, and explicit v1 scope'),
        t('Aturan bisnis yang wajib dipatuhi modul lain', 'Non-negotiable business rules across modules'),
        t('Kriteria keberhasilan yang bisa diukur saat rilis', 'Measurable release acceptance criteria'),
      ],
      filename: '01_PRD.md',
      snippetLines: [
        { kind: 'h1', text: '# PRD' },
        { kind: 'h2', text: t('## Tujuan', '## Goal') },
        {
          kind: 'body',
          text: t(
            'Menghilangkan selisih stok di minimarket saat pergantian shift.',
            'Eliminate stock discrepancies across retail shift handovers.',
          ),
        },
        { kind: 'blank', text: '' },
        { kind: 'h2', text: t('## Aturan Inti', '## Core Rules') },
        {
          kind: 'body',
          text: t(
            '- Stok berkurang otomatis saat penjualan berhasil.',
            '- Deduct stock only when a sale succeeds.',
          ),
        },
        {
          kind: 'body',
          text: t(
            '- Multi-cabang dan loyalitas keluar dari cakupan v1.',
            '- Multi-branch and loyalty programs stay out of v1.',
          ),
        },
        { kind: 'blank', text: '' },
        { kind: 'h2', text: t('## Target Rilis', '## Release Target') },
        {
          kind: 'body',
          text: t(
            'Checkout selesai di bawah 30 detik dengan selisih kas Rp0.',
            'Checkout under 30s with zero end-of-shift cash variance.',
          ),
        },
      ],
    },
    {
      id: 'architecture',
      step: '02 / 06',
      tabTitle: t('Arsitektur', 'Architecture'),
      tabSub: t('Desain sistem', 'System design'),
      fullTitle: t('Arsitektur: Desain Sistem dan Alur Data', 'Architecture: System Design and Data Flow'),
      description: t(
        'Memetakan batas modul, alur transaksi Mermaid, autentikasi, serta aturan konsistensi data sesuai PRD.',
        'Maps service boundaries, Mermaid transaction flows, authentication, and consistency guarantees from the PRD.',
      ),
      bullets: [
        t('Pemisahan modul UI, layanan bisnis, dan penyimpanan', 'Clear boundaries for UI, services, and storage'),
        t('Diagram alur transaksi utama dalam format Mermaid', 'Core transaction flows in Mermaid syntax'),
        t('Penanganan kegagalan jaringan dan idempotensi', 'Failure recovery and idempotency rules'),
      ],
      filename: '02_Architecture.md',
      snippetLines: [
        { kind: 'h1', text: t('# Arsitektur', '# Architecture') },
        { kind: 'h2', text: t('## Alur Checkout Kasir', '## Checkout Flow') },
        { kind: 'code', text: 'POS UI -> POST /api/v1/sales -> Ledger -> StockTx' },
        { kind: 'blank', text: '' },
        { kind: 'h2', text: t('## Jaminan Konsistensi', '## Consistency Rules') },
        {
          kind: 'body',
          text: t(
            '- Setiap checkout membawa idempotency_key unik.',
            '- Every checkout request requires a unique idempotency_key.',
          ),
        },
        {
          kind: 'body',
          text: t(
            '- Potong stok dan catat kas dalam satu transaksi DB.',
            '- Deduct stock and record cash in one atomic DB transaction.',
          ),
        },
      ],
    },
    {
      id: 'database',
      step: '03 / 06',
      tabTitle: 'Database',
      tabSub: t('Skema data', 'Data schema'),
      fullTitle: t('Database: Skema Tabel dan Relasi', 'Database: Tables and Relations'),
      description: t(
        'Mendefinisikan nama tabel, kolom, indeks, dan relasi entitas agar implementasi tidak menebak struktur data.',
        'Defines exact table names, columns, indexes, and entity constraints so builds avoid guesswork.',
      ),
      bullets: [
        t('Daftar tabel, tipe kolom, dan constraint unik', 'Tables, column types, and unique constraints'),
        t('Diagram ERD dan kunci relasi antar entitas', 'ERD diagram and foreign key relations'),
        t('Indeks komposit untuk query transaksi terpadat', 'Composite indexes for high-traffic queries'),
      ],
      filename: '03_Database.md',
      snippetLines: [
        { kind: 'h1', text: '# Database' },
        { kind: 'h2', text: '## sales & stock_movements' },
        { kind: 'code', text: 'sales(id, shift_id, total_cents, idempotency_key UNIQUE)' },
        { kind: 'code', text: 'stock_movements(id, sku_id, delta_qty, ref_sale_id)' },
        { kind: 'blank', text: '' },
        { kind: 'h2', text: t('## Invarian Data', '## Data Invariants') },
        {
          kind: 'body',
          text: t(
            'Saldo stok selalu dihitung dari ledger stock_movements.',
            'Stock balances always derive from stock_movements ledger rows.',
          ),
        },
      ],
    },
    {
      id: 'api',
      step: '04 / 06',
      tabTitle: 'API',
      tabSub: t('Kontrak layanan', 'Service contracts'),
      fullTitle: t('API: Kontrak Endpoint dan Kode Galat', 'API: Endpoint Contracts and Error Codes'),
      description: t(
        'Mengunci rute HTTP, payload JSON, penjagaan peran, dan kode galat memakai entitas yang sama dengan Database.',
        'Locks HTTP routes, JSON payloads, role guards, and error responses against the exact Database schema.',
      ),
      bullets: [
        t('Inventaris endpoint REST beserta metode dan header', 'REST endpoint inventory with methods and headers'),
        t('Bentuk request dan respons JSON dengan validasi tepi', 'Request and response JSON shapes with edge validation'),
        t('Kode error standar beserta aturan peran admin dan kasir', 'Standard error codes with admin and cashier guards'),
      ],
      filename: '04_API_Contracts.md',
      snippetLines: [
        { kind: 'h1', text: '# API Contracts' },
        { kind: 'h2', text: '## POST /api/v1/sales' },
        { kind: 'code', text: 'Header: Idempotency-Key: <uuid>' },
        { kind: 'code', text: 'Body:   { shiftId, items: [{ skuId, qty }] }' },
        { kind: 'blank', text: '' },
        { kind: 'h2', text: t('## Respons & Galat', '## Responses & Errors') },
        { kind: 'code', text: '201 Created      -> { saleId, receiptNo, change }' },
        { kind: 'code', text: '409 OUT_OF_STOCK -> { skuId, availableQty }' },
      ],
    },
    {
      id: 'tasks',
      step: '05 / 06',
      tabTitle: t('Tugas', 'Tasks'),
      tabSub: t('Urutan kerja', 'Build order'),
      fullTitle: t('Tugas: Rencana Eksekusi Bertahap', 'Tasks: Phased Execution Checklist'),
      description: t(
        'Memecah spesifikasi menjadi potongan kerja berurutan lengkap dengan kriteria uji yang jelas.',
        'Breaks the specification into dependency-ordered slices with concrete verification criteria.',
      ),
      bullets: [
        t('Urutan kerja mulai dari migrasi skema sampai antarmuka', 'Work order from schema migrations up to UI'),
        t('Setiap tugas merujuk nama tabel dan endpoint yang terkunci', 'Each slice cites locked table and endpoint names'),
        t('Kriteria penerimaan terukur untuk tim maupun agen AI', 'Testable acceptance checks for teams or AI agents'),
      ],
      filename: '05_Task_Checklist.md',
      snippetLines: [
        { kind: 'h1', text: t('# Daftar Tugas', '# Task Checklist') },
        { kind: 'h2', text: t('## Fase 1: Skema & Layanan', '## Phase 1: Schema & Core Service') },
        {
          kind: 'body',
          text: t(
            '[ ] T-01 Migrasi tabel products, shifts, sales, stock_movements',
            '[ ] T-01 Migrate products, shifts, sales, stock_movements',
          ),
        },
        {
          kind: 'body',
          text: t(
            '[ ] T-02 Implementasi POST /api/v1/sales + uji idempotency',
            '[ ] T-02 Implement POST /api/v1/sales + idempotency tests',
          ),
        },
        { kind: 'blank', text: '' },
        { kind: 'h2', text: t('## Fase 2: Layar Kasir', '## Phase 2: Cashier UI') },
        {
          kind: 'body',
          text: t(
            '[ ] T-03 Layar scan barcode + cetak struk di bawah 30 detik',
            '[ ] T-03 Barcode scan flow + receipt printing under 30s',
          ),
        },
      ],
    },
    {
      id: 'memory',
      step: '06 / 06',
      tabTitle: t('Memori', 'Memory'),
      tabSub: t('Konteks proyek', 'Project context'),
      fullTitle: t('Memori: Paket Konteks Lintas Sesi', 'Memory: Cross-Session Project Context'),
      description: t(
        'Menyimpan keputusan terkunci, glosarium domain, dan invarian sistem agar konteks tetap utuh lintas sesi.',
        'Preserves locked decisions, domain terms, and invariants so context stays intact across sessions.',
      ),
      bullets: [
        t('Keputusan arsitektur beserta alasan pemilihannya', 'Architectural decisions and why they were made'),
        t('Glosarium istilah agar penamaan tetap seragam', 'Domain glossary to keep naming consistent'),
        t('Instruksi baca siap tempel ke Cursor, Codex, atau Claude Code', 'Copy-ready reading order for Cursor, Codex, or Claude Code'),
      ],
      filename: '06_Project_Memory.md',
      snippetLines: [
        { kind: 'h1', text: t('# Memori Proyek', '# Project Memory') },
        { kind: 'h2', text: t('## Keputusan Terkunci', '## Locked Decisions') },
        {
          kind: 'body',
          text: t(
            '- Harga dan kas disimpan dalam integer rupiah tanpa float.',
            '- Store currency in integer minor units without floats.',
          ),
        },
        {
          kind: 'body',
          text: t(
            '- Penyesuaian stok wajib mencatat actor_id dan alasan.',
            '- Every stock adjustment records actor_id and reason.',
          ),
        },
        { kind: 'blank', text: '' },
        { kind: 'h2', text: t('## Urutan Baca Agent', '## Agent Reading Order') },
        { kind: 'code', text: '06_Memory -> 01_PRD -> 03_DB -> 04_API -> 05_Tasks' },
      ],
    },
  ];

  const active = stages[activeIndex] ?? stages[0]!;

  function handleTabKeyDown(e: KeyboardEvent<HTMLButtonElement>, idx: number) {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      const next = (idx + 1) % stages.length;
      setActiveIndex(next);
      document.getElementById(`stage-tab-${stages[next]?.id}`)?.focus();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const prev = (idx - 1 + stages.length) % stages.length;
      setActiveIndex(prev);
      document.getElementById(`stage-tab-${stages[prev]?.id}`)?.focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      setActiveIndex(0);
      document.getElementById(`stage-tab-${stages[0]?.id}`)?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      const last = stages.length - 1;
      setActiveIndex(last);
      document.getElementById(`stage-tab-${stages[last]?.id}`)?.focus();
    }
  }

  return (
    <section
      id="enam-dokumen"
      aria-labelledby="enam-dokumen-heading"
      className="bg-sidebar py-16 sm:py-20 lg:py-24 scroll-mt-18"
    >
      <div className="mx-auto w-full max-w-[1280px] px-6 lg:px-10">
        <div className="max-w-[58ch] space-y-3">
          <h2
            id="enam-dokumen-heading"
            className="text-[clamp(1.85rem,3vw,2.75rem)] font-medium leading-[1.12] tracking-[-0.03em] text-ink"
          >
            {t('Enam dokumen dalam satu alur', 'Six documents in one flow')}
          </h2>
          <p className="text-base leading-relaxed text-ink-2">
            {t(
              'Setiap dokumen merujuk keputusan dokumen sebelumnya, sehingga perubahan di PRD ikut tercermin hingga daftar tugas.',
              'Each document references the previous one, so a PRD change carries all the way down to the task list.',
            )}
          </p>
        </div>

        {/* 6 stage selector tabs */}
        <div
          role="tablist"
          aria-label={t('Tahapan enam dokumen spesifikasi', 'Six specification document stages')}
          className="mt-8 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6"
        >
          {stages.map((stage, idx) => {
            const selected = idx === activeIndex;
            return (
              <button
                key={stage.id}
                id={`stage-tab-${stage.id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={`stage-panel-${stage.id}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => setActiveIndex(idx)}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
                className={cn(
                  'rr-btn flex min-h-[76px] flex-col items-start rounded-lg border p-3.5 text-left transition-colors',
                  selected
                    ? 'border-accent bg-surface'
                    : 'border-line bg-canvas/75 hover:border-line-strong hover:bg-surface',
                )}
              >
                <span
                  className={cn(
                    'font-mono text-[13px] font-medium',
                    selected ? 'text-accent-ink' : 'text-ink-3',
                  )}
                >
                  {stage.step}
                </span>
                <span className="mt-1 text-[15px] font-semibold text-ink">{stage.tabTitle}</span>
                <span className="mt-0.5 text-[13px] leading-snug text-ink-2">{stage.tabSub}</span>
              </button>
            );
          })}
        </div>

        {/* Single flat 2-column app-frame (max 2 boxes deep, zero shadow-panel) */}
        <div
          id={`stage-panel-${active.id}`}
          role="tabpanel"
          aria-labelledby={`stage-tab-${active.id}`}
          className="mt-4 grid overflow-hidden rounded-xl border border-line-strong bg-surface lg:grid-cols-12"
        >
          <div className="min-w-0 space-y-5 p-6 sm:p-8 lg:col-span-5 lg:border-r lg:border-line">
            <div className="space-y-2.5">
              <h3 className="text-xl font-medium tracking-tight text-ink">{active.fullTitle}</h3>
              <p className="text-base leading-relaxed text-ink-2">{active.description}</p>
            </div>
            <ul className="divide-y divide-line border-t border-line text-[15px] text-ink">
              {active.bullets.map((item) => (
                <li key={item} className="py-3 leading-snug">
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div
            data-ui="doc-preview"
            className="min-w-0 flex flex-col bg-canvas/60 lg:col-span-7"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3 font-mono text-[13px] text-ink-2">
              <span>{active.filename}</span>
              <span>{t('Kasir Minimarket', 'Retail POS')}</span>
            </div>
            <pre className="flex-1 overflow-x-auto p-5 font-mono text-[13px] leading-7 sm:p-7">
              <code>
                {active.snippetLines.map((line, idx) => {
                  if (line.kind === 'blank') {
                    return <span key={idx} className="block h-3" aria-hidden="true" />;
                  }
                  if (line.kind === 'h1') {
                    return (
                      <span key={idx} className="block text-ink-3">
                        {line.text}
                      </span>
                    );
                  }
                  if (line.kind === 'h2') {
                    return (
                      <span key={idx} className="block font-semibold text-ready-ink">
                        {line.text}
                      </span>
                    );
                  }
                  if (line.kind === 'code') {
                    return (
                      <span key={idx} className="block text-accent-ink">
                        {line.text}
                      </span>
                    );
                  }
                  return (
                    <span key={idx} className="block text-ink">
                      {line.text}
                    </span>
                  );
                })}
              </code>
            </pre>
          </div>
        </div>
      </div>
    </section>
  );
}

interface SpecScenario {
  id: string;
  label: string;
  summary: string;
  withoutSnippet: string;
  withoutOutcome: string;
  fileTag: string;
  withLines: string[];
  withOutcome: string;
}

export function WhySpecFirstSection() {
  const { t } = useLocale();
  const [activeIndex, setActiveIndex] = useState(0);

  const scenarios: SpecScenario[] = [
    {
      id: 'scope',
      label: t('Cakupan v1', 'v1 Scope'),
      summary: t('Batas fitur terkunci sejak awal', 'Feature bounds locked early'),
      withoutSnippet: t(
        '"Sekalian tambah multi-cabang dan poin loyalitas ya..."',
        '"Add multi-branch and loyalty points while you are at it..."',
      ),
      withoutOutcome: t(
        'Fitur terus melebar di tengah sprint dan rilis pertama tertunda.',
        'Scope creeps mid-sprint and the first release keeps slipping.',
      ),
      fileTag: t('01_PRD.md · Terkunci', '01_PRD.md · Locked'),
      withLines: [
        t('v1: Kasir 1 cabang + kontrol stok shift', 'v1: Single-branch POS + shift stock ledger'),
        t('Out of scope: Multi-cabang, poin loyalitas', 'Out of scope: Multi-branch, loyalty points'),
      ],
      withOutcome: t(
        'Aktor, alur utama, dan batas v1 disepakati sebelum kode ditulis.',
        'Actors, core flows, and v1 bounds are settled before coding starts.',
      ),
    },
    {
      id: 'schema',
      label: t('Konsistensi skema', 'Schema alignment'),
      summary: t('Satu kamus nama dari DB sampai tugas', 'One naming contract from DB to tasks'),
      withoutSnippet: 'DB: items.stock_count  !=  API: POST /checkout { qty_used }',
      withoutOutcome: t(
        'Agen AI menebak nama kolom dan payload secara berbeda antar file.',
        'AI agents guess column names and payloads differently across files.',
      ),
      fileTag: '03_Database.md -> 04_API_Contracts.md',
      withLines: [
        'stock_movements(sku_id, delta_qty, ref_sale_id)',
        'POST /api/v1/sales -> { shiftId, items: [{ skuId, qty }] }',
      ],
      withOutcome: t(
        'Nama tabel, endpoint, dan daftar tugas merujuk entitas yang sama.',
        'Tables, endpoints, and tasks reference identical entity names.',
      ),
    },
    {
      id: 'revisions',
      label: t('Jejak revisi', 'Revision trail'),
      summary: t('Perubahan hulu menandai dokumen hilir', 'Upstream edits flag downstream docs'),
      withoutSnippet: t(
        '"Aturan diskon diubah di chat kemarin, file mana yang terbaru?"',
        '"Discount rules changed in chat yesterday, which file is current?"',
      ),
      withoutOutcome: t(
        'Keputusan tercecer di percakapan dan tim bekerja dari versi lama.',
        'Decisions scatter across chat threads and teammates build stale specs.',
      ),
      fileTag: t('v1 -> v2 · Sinkronisasi hilir', 'v1 -> v2 · Downstream sync'),
      withLines: [
        t('01_PRD.md v2 -> aturan pajak dan retur diperbarui', '01_PRD.md v2 -> tax and refund rules updated'),
        t('Status hilir: 03_Database & 04_API [Perlu diselaraskan]', 'Downstream: 03_Database & 04_API [Needs sync]'),
      ],
      withOutcome: t(
        'Riwayat versi tersimpan lengkap dan dokumen terdampak otomatis ditandai.',
        'Every version stays auditable and impacted specs are flagged automatically.',
      ),
    },
    {
      id: 'memory',
      label: t('Konteks lintas sesi', 'Cross-session memory'),
      summary: t('Pindah agen tanpa mengulang dari nol', 'Switch agents without starting over'),
      withoutSnippet: t(
        'Sesi baru di Cursor/Codex -> harga jadi float, audit stok lupa dicatat',
        'New Cursor/Codex session -> prices turn float, stock audit skipped',
      ),
      withoutOutcome: t(
        'Setiap ganti sesi atau anggota tim, aturan penting ikut terlupakan.',
        'Important invariants vanish whenever sessions or teammates change.',
      ),
      fileTag: t('06_Project_Memory.md · Paket Agen', '06_Project_Memory.md · Agent Pack'),
      withLines: [
        t(
          'Invarian: harga integer rupiah · penyesuaian stok wajib actor_id',
          'Invariants: integer currency · stock edits require actor_id',
        ),
        t(
          'Urutan baca: 06_Memory -> 01_PRD -> 03_DB -> 04_API -> 05_Tasks',
          'Read order: 06_Memory -> 01_PRD -> 03_DB -> 04_API -> 05_Tasks',
        ),
      ],
      withOutcome: t(
        'Paket Memori menjaga invarian tetap terbaca di setiap sesi coding.',
        'The Memory bundle keeps project invariants intact across coding sessions.',
      ),
    },
  ];

  const active = scenarios[activeIndex] ?? scenarios[0]!;

  function handleScenarioKeyDown(e: KeyboardEvent<HTMLButtonElement>, idx: number) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      e.preventDefault();
      const next = (idx + 1) % scenarios.length;
      setActiveIndex(next);
      document.getElementById(`spec-scenario-tab-${scenarios[next]?.id}`)?.focus();
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const prev = (idx - 1 + scenarios.length) % scenarios.length;
      setActiveIndex(prev);
      document.getElementById(`spec-scenario-tab-${scenarios[prev]?.id}`)?.focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      setActiveIndex(0);
      document.getElementById(`spec-scenario-tab-${scenarios[0]?.id}`)?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      const last = scenarios.length - 1;
      setActiveIndex(last);
      document.getElementById(`spec-scenario-tab-${scenarios[last]?.id}`)?.focus();
    }
  }

  return (
    <section
      id="alur-spesifikasi"
      aria-labelledby="alur-spesifikasi-heading"
      className="overflow-x-clip bg-inverse py-16 text-ink-inverse sm:py-24 scroll-mt-18"
    >
      <div className="mx-auto w-full max-w-[1280px] px-6 lg:px-10">
        {/* Balanced asymmetric section header */}
        <div className="grid gap-5 lg:grid-cols-12 lg:items-end lg:gap-10">
          <div className="lg:col-span-7">
            <h2
              id="alur-spesifikasi-heading"
              className="max-w-[18ch] text-[clamp(1.9rem,3.2vw,2.85rem)] font-medium leading-[1.08] tracking-[-0.03em] text-ink-inverse"
            >
              {t(
                'Mengunci keputusan sebelum baris kode pertama',
                'Lock decisions before the first line of code',
              )}
            </h2>
          </div>
          <div className="lg:col-span-5 lg:pb-1">
            <p className="max-w-[44ch] text-base leading-relaxed text-ink-inverse-2">
              {t(
                'Spesifikasi tertulis memotong debat ulang dan tebak-tebakan skema di tengah pengerjaan.',
                'Written specifications prevent mid-build scope drift and schema guesswork.',
              )}
            </p>
          </div>
        </div>

        {/* Asymmetric Spec Decision Ledger + Signature Chamfered Evidence Dossier */}
        <div className="mt-10 grid gap-6 lg:mt-12 lg:grid-cols-12 lg:items-stretch lg:gap-10">
          <div
            role="tablist"
            aria-label={t('Perbandingan skenario perancangan', 'Specification scenario comparisons')}
            className="grid grid-cols-2 gap-2.5 lg:col-span-5 lg:flex lg:flex-col lg:gap-0 lg:border-t lg:border-line-inverse"
          >
            {scenarios.map((item, idx) => {
              const selected = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  id={`spec-scenario-tab-${item.id}`}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls={`spec-scenario-panel-${item.id}`}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setActiveIndex(idx)}
                  onKeyDown={(e) => handleScenarioKeyDown(e, idx)}
                  className={cn(
                    'rr-btn group flex min-h-14 flex-col justify-center rounded-lg border p-3.5 text-left transition-colors',
                    'lg:flex-1 lg:rounded-none lg:border-0 lg:border-b lg:border-line-inverse lg:px-5 lg:py-4',
                    selected
                      ? 'border-accent-inverse bg-inverse-surface text-ink-inverse lg:border-l-2 lg:border-l-accent-inverse'
                      : 'border-line-inverse bg-inverse-surface/35 text-ink-inverse-2 hover:bg-inverse-surface/65 hover:text-ink-inverse lg:bg-transparent',
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    {selected && (
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 shrink-0 bg-accent-inverse"
                      />
                    )}
                    <span
                      className={cn(
                        'text-[15px] font-medium leading-snug',
                        selected ? 'text-ink-inverse' : 'text-ink-inverse-2 group-hover:text-ink-inverse',
                      )}
                    >
                      {item.label}
                    </span>
                  </span>
                  <span
                    className={cn(
                      'mt-1 block text-[13.5px] leading-snug',
                      selected ? 'text-ink-inverse-2' : 'text-ink-inverse-3',
                    )}
                  >
                    {item.summary}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative min-w-0 lg:col-span-7">
            {/* Masked subtle drafting grid behind the dossier only */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-4 hidden lg:block"
              style={{
                backgroundImage:
                  'linear-gradient(to right, color-mix(in srgb, var(--border-inverse) 42%, transparent) 1px, transparent 1px), linear-gradient(to bottom, color-mix(in srgb, var(--border-inverse) 42%, transparent) 1px, transparent 1px)',
                backgroundSize: '32px 32px',
                maskImage: 'radial-gradient(ellipse at center, black 35%, transparent 78%)',
                WebkitMaskImage: 'radial-gradient(ellipse at center, black 35%, transparent 78%)',
              }}
            />

            {/* Signature chamfered backing sheet */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-3 top-3 -bottom-2.5 hidden border border-line-inverse/75 bg-inverse-surface/40 sm:block"
              style={{
                clipPath: 'polygon(0 0, calc(100% - 26px) 0, 100% 26px, 100% 100%, 0 100%)',
              }}
            />

            {/* Foreground chamfered evidence dossier */}
            <div
              id={`spec-scenario-panel-${active.id}`}
              role="tabpanel"
              aria-labelledby={`spec-scenario-tab-${active.id}`}
              data-ui="spec-compare"
              className="relative min-w-0 border border-line-inverse bg-inverse-surface p-6 sm:p-8"
              style={{
                clipPath: 'polygon(0 0, calc(100% - 26px) 0, 100% 26px, 100% 100%, 0 100%)',
              }}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 26 26"
                className="pointer-events-none absolute right-0 top-0 h-[26px] w-[26px]"
              >
                <polygon
                  points="0,0 0,26 26,26"
                  fill="var(--border-inverse)"
                  stroke="var(--border-inverse)"
                  strokeWidth="1"
                />
              </svg>

              {/* Zone A: Without specification */}
              <div className="border-b border-line-inverse pb-6 pr-8">
                <h3 className="text-[13px] font-medium text-[#f69494]">
                  {t('Tanpa spesifikasi', 'Without a specification')}
                </h3>
                <div className="mt-3 overflow-x-auto rounded-lg border border-line-inverse bg-inverse/75 px-4 py-3 font-mono text-[13px] leading-relaxed text-ink-inverse-3 line-through decoration-[#f69494]/65">
                  <code>{active.withoutSnippet}</code>
                </div>
                <p className="mt-3 text-[15px] leading-relaxed text-ink-inverse-2">
                  {active.withoutOutcome}
                </p>
              </div>

              {/* Zone B: With Rencang-Rancang */}
              <div className="pt-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-[13px] font-medium text-accent-inverse">
                    {t('Dengan Rencang-Rancang', 'With Rencang-Rancang')}
                  </h3>
                  <span className="font-mono text-[13px] text-ink-inverse-3">
                    {active.fileTag}
                  </span>
                </div>
                <div className="mt-3 overflow-x-auto rounded-lg border border-accent-inverse/50 bg-inverse px-4 py-3.5 font-mono text-[13px] leading-7">
                  <code>
                    {active.withLines.map((line, i) => (
                      <span
                        key={line}
                        className={cn(
                          'block',
                          i === 0 ? 'text-accent-inverse' : 'text-ink-inverse',
                        )}
                      >
                        {line}
                      </span>
                    ))}
                  </code>
                </div>
                <p className="mt-3 text-base leading-relaxed text-ink-inverse">
                  {active.withOutcome}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Typographic Name Colophon */}
        <div className="mt-14 grid gap-8 border-t border-line-inverse pt-10 lg:grid-cols-12 lg:items-center">
          <div className="grid grid-cols-2 gap-6 sm:gap-8 lg:col-span-6">
            <div>
              <span className="block text-[clamp(1.65rem,2.4vw,2.2rem)] font-medium leading-none tracking-[-0.03em] text-ink-inverse">
                rencang
              </span>
              <span className="mt-2 block text-[13.5px] font-medium text-accent-inverse">
                {t('Teman · Bahasa Jawa', 'Companion · Javanese')}
              </span>
            </div>
            <div className="border-l border-line-inverse pl-6 sm:pl-8">
              <span className="block text-[clamp(1.65rem,2.4vw,2.2rem)] font-medium leading-none tracking-[-0.03em] text-ink-inverse">
                rancang
              </span>
              <span className="mt-2 block text-[13.5px] text-ink-inverse-3">
                {t('Menyusun rencana · Indonesia', 'To design · Indonesian')}
              </span>
            </div>
          </div>
          <div className="lg:col-span-6">
            <p className="max-w-[50ch] text-base leading-relaxed text-ink-inverse-2">
              {t(
                'Studio bekerja sebagai teman diskusi terstruktur yang menemani kamu menyusun keputusan teknis sebelum satu baris kode pun ditulis.',
                'The Studio works beside you as a structured partner to lock technical decisions before a single line of code is written.',
              )}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

export function LandingFaqSection() {
  const { t } = useLocale();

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
      className="bg-canvas py-16 sm:py-24 scroll-mt-18"
    >
      <div className="mx-auto w-full max-w-[1280px] px-6 lg:px-10">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-4 space-y-4">
            <h2
              id="pertanyaan-heading"
              className="text-[clamp(1.85rem,3vw,2.5rem)] font-medium leading-[1.12] tracking-[-0.03em] text-ink"
            >
              {t('Pertanyaan umum', 'Common questions')}
            </h2>
            <p className="text-base leading-relaxed text-ink-2">
              {t(
                'Ringkasan cara kerja Rencang-Rancang, ekspor spesifikasi, dan riwayat revisi.',
                'How Rencang-Rancang structures specs, exports bundles, and tracks revisions.',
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
            <dl className="divide-y divide-line border-y border-line">
              {faqs.map((item) => (
                <div key={item.q} className="py-6">
                  <dt className="text-lg font-medium text-ink">{item.q}</dt>
                  <dd className="mt-2.5 text-base leading-relaxed text-ink-2">{item.a}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}
