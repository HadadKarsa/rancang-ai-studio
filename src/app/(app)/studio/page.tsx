'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Archive,
  ArchiveRestore,
  Building2,
  FolderOpen,
  Layers,
  LayoutDashboard,
  MoreHorizontal,
  Search,
  Store,
  Terminal,
  Trash2,
  X,
  SlidersHorizontal,
} from 'lucide-react';
import { api, ApiError } from '@/lib/client/api';
import { isByokSessionReady } from '@/lib/client/byokSession';
import { AiOutputLangPicker } from '@/components/LanguageToggle';
import { useLocale, type Locale } from '@/lib/i18n/LocaleProvider';
import type { DatabaseEngine, ProjectPurpose } from '@/lib/db/enums';
import { DATABASE_ENGINE_LABEL, formatTimeAgo, getPurposeLabel } from '@/components/workspace/types';
import {
  Badge,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  useToast,
} from '@/components/ui';
import { cn } from '@/lib/cn';

type ProjectStatus = 'draft' | 'interviewing' | 'generating' | 'ready' | 'archived';

interface Project {
  id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  icon: string | null;
  accentColor: string;
  updatedAt: string;
  createdAt: string;
  docsReady: number;
  docsTotal: number;
  purpose: ProjectPurpose | null;
  databaseEngine?: DatabaseEngine | null;
}

type Counts = {
  all: number;
  draft: number;
  interviewing: number;
  generating: number;
  ready: number;
  archived: number;
};

interface ListResp {
  projects: Project[];
  counts: Counts;
  pagination: { total: number; limit: number; nextCursor: { value: string; id: string } | null };
}

interface TemplateItem {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  icon: string;
  accentColor: string;
  baselineAssumptions: string[];
  defaultQuestions: string[];
  usageCount: number;
}

type SortKey = 'updated_at:desc' | 'created_at:desc' | 'name:asc';

const ACCENTS = ['#c2410c', '#0f766e', '#3d5a80', '#7a3b69', '#8f6b2e', '#335c67'];

function TemplateIcon({ category }: { category: string }) {
  if (category === 'saas') return <Building2 className="h-4 w-4" aria-hidden="true" />;
  if (category === 'marketplace') return <Store className="h-4 w-4" aria-hidden="true" />;
  if (category === 'ai') return <Terminal className="h-4 w-4" aria-hidden="true" />;
  if (category === 'internal') return <LayoutDashboard className="h-4 w-4" aria-hidden="true" />;
  return <Layers className="h-4 w-4" aria-hidden="true" />;
}

function deriveProjectName(idea: string, locale: Locale, fallbackTemplate?: string): string {
  const firstLine = idea.split(/\n|[.!?]/)[0]?.trim() ?? '';
  const words = firstLine.split(/\s+/).filter(Boolean).slice(0, 6).join(' ');
  const fallback = locale === 'en' ? 'New Project' : 'Proyek Baru';
  const candidate = words.length >= 3 ? words : fallbackTemplate || fallback;
  return candidate.slice(0, 80);
}

export default function StudioPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { locale, t } = useLocale();

  const purposeOptions: { value: ProjectPurpose; label: string; hint: string }[] = useMemo(
    () => [
      {
        value: 'documentation',
        label: t('Dokumentasi', 'Documentation'),
        hint: t(
          'Tugas kuliah atau proyek PM: spesifikasi yang bisa dibaca sendiri.',
          'Coursework or PM handoffs: clear standalone specifications.',
        ),
      },
      {
        value: 'team',
        label: t('Implementasi sendiri atau tim', 'Solo or team implementation'),
        hint: t(
          'Kontrak teknis, dependensi, dan kriteria penerimaan yang bisa diuji.',
          'Technical contracts, dependencies, and testable acceptance criteria.',
        ),
      },
      {
        value: 'ai_agent',
        label: t('Implementasi dengan AI agent', 'AI agent implementation'),
        hint: t(
          'Bundle spesifikasi plus instruksi siap tempel untuk agent.',
          'Specification bundle plus copy-ready instructions for AI agents.',
        ),
      },
    ],
    [t],
  );

  const statusLabel: Record<ProjectStatus, string> = useMemo(
    () => ({
      draft: 'Draft',
      interviewing: t('Wawancara', 'Interview'),
      generating: t('Menulis', 'Writing'),
      ready: t('Siap', 'Ready'),
      archived: t('Arsip', 'Archived'),
    }),
    [t],
  );

  const filters: { key: ProjectStatus | 'all'; label: string }[] = useMemo(
    () => [
      { key: 'all', label: t('Semua', 'All') },
      { key: 'draft', label: 'Draft' },
      { key: 'interviewing', label: t('Wawancara', 'Interview') },
      { key: 'generating', label: t('Menulis', 'Writing') },
      { key: 'ready', label: t('Siap', 'Ready') },
      { key: 'archived', label: t('Arsip', 'Archived') },
    ],
    [t],
  );

  const sorts: { key: SortKey; label: string }[] = useMemo(
    () => [
      { key: 'updated_at:desc', label: t('Terbaru diubah', 'Recently updated') },
      { key: 'created_at:desc', label: t('Terbaru dibuat', 'Newest first') },
      { key: 'name:asc', label: t('Nama A-Z', 'Name A-Z') },
    ],
    [t],
  );

  const categoryLabel: Record<string, string> = useMemo(
    () => ({
      saas: 'SaaS',
      marketplace: 'Marketplace',
      ai: t('Agen AI', 'AI Agent'),
      internal: 'Internal',
      content: t('Konten', 'Content'),
      other: t('Lainnya', 'Other'),
    }),
    [t],
  );

  // Quick-Start Composer state
  const [idea, setIdea] = useState('');
  const [customTitle, setCustomTitle] = useState('');
  const [showOptions, setShowOptions] = useState(false);
  const [purpose, setPurpose] = useState<ProjectPurpose | null>(null);
  const [databaseEngine, setDatabaseEngine] = useState<DatabaseEngine | null>(null);
  const [purposeHelpOpen, setPurposeHelpOpen] = useState(false);
  const [launchChoiceOpen, setLaunchChoiceOpen] = useState(false);
  const [launchModePending, setLaunchModePending] = useState<'interview' | 'direct' | null>(null);
  const [accent, setAccent] = useState(ACCENTS[0]!);
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateItem | null>(null);
  const [creating, setCreating] = useState(false);
  const composerRef = useRef<HTMLTextAreaElement | null>(null);

  // Templates from API
  const [templates, setTemplates] = useState<TemplateItem[]>([]);
  const [templatesLoaded, setTemplatesLoaded] = useState(false);

  // Model readiness: null until known, so the banner never flashes on load.
  const [hasModel, setHasModel] = useState<boolean | null>(null);

  // Projects list state
  const [data, setData] = useState<ListResp | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<ProjectStatus | 'all'>('all');
  const [sort, setSort] = useState<SortKey>('updated_at:desc');
  const [refreshTick, setRefreshTick] = useState(0);

  // Delete / Archive state
  const [confirmDel, setConfirmDel] = useState<Project | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [delError, setDelError] = useState<string | null>(null);
  const debounce = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let alive = true;
    api
      .get<{ templates: TemplateItem[] }>('/templates')
      .then((res) => {
        if (alive) {
          setTemplates(res.templates ?? []);
          setTemplatesLoaded(true);
        }
      })
      .catch(() => {
        if (alive) setTemplatesLoaded(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    Promise.all([
      api.get<{ presets: { isDefault: boolean }[] }>('/settings/presets').catch(() => ({ presets: [] })),
      api
        .get<{ managed: { enabled: boolean } }>('/settings/managed')
        .catch(() => ({ managed: { enabled: false } })),
    ])
      .then(([pre, mgd]) => {
        if (!alive) return;
        const ready =
          isByokSessionReady() ||
          mgd.managed?.enabled === true ||
          (pre.presets ?? []).length > 0;
        setHasModel(ready);
      })
      .catch(() => {
        if (alive) setHasModel(null);
      });
    return () => {
      alive = false;
    };
  }, []);

  const query = useCallback(
    (cursor?: { value: string; id: string }) => {
      const params = new URLSearchParams();
      if (q.trim()) params.set('q', q.trim());
      if (status !== 'all') params.set('status', status);
      const [col, dir] = sort.split(':') as [string, string];
      params.set('sort', col);
      params.set('order', dir);
      if (cursor) {
        params.set('cursorValue', cursor.value);
        params.set('cursorId', cursor.id);
      }
      return `/projects?${params.toString()}`;
    },
    [q, status, sort],
  );

  useEffect(() => {
    let stale = false;
    if (debounce.current) clearTimeout(debounce.current);

    const run = () => {
      api
        .get<ListResp>(query())
        .then((d) => {
          if (!stale) {
            setData(d);
            setError(null);
          }
        })
        .catch((e: unknown) => {
          if (!stale) setError(e instanceof ApiError ? e.message : t('Gagal memuat proyek', 'Failed to load projects'));
        });
    };

    if (q.trim().length > 0) {
      debounce.current = setTimeout(run, 180);
    } else {
      run();
    }

    return () => {
      stale = true;
      if (debounce.current) clearTimeout(debounce.current);
    };
  }, [query, q, refreshTick, t]);

  function requestLaunch() {
    const trimmedIdea = idea.trim();
    const trimmedTitle = customTitle.trim();
    if (!trimmedIdea && !trimmedTitle && !selectedTemplate) return;
    setLaunchChoiceOpen(true);
  }

  async function launchProject(startMode: 'interview' | 'direct') {
    const trimmedIdea = idea.trim();
    const trimmedTitle = customTitle.trim();
    if (!trimmedIdea && !trimmedTitle && !selectedTemplate) return;

    setCreating(true);
    setLaunchModePending(startMode);
    setError(null);
    const projectName =
      trimmedTitle ||
      deriveProjectName(
        trimmedIdea || selectedTemplate?.name || t('Proyek Baru', 'New Project'),
        locale,
        selectedTemplate?.name,
      );
    const description = trimmedIdea || selectedTemplate?.description || undefined;

    try {
      const { project } = await api.post<{ project: Project }>('/projects', {
        name: projectName,
        description,
        templateId: selectedTemplate?.id,
        accentColor: accent,
        purpose: purpose ?? undefined,
        databaseEngine: databaseEngine ?? undefined,
      });

      setLaunchChoiceOpen(false);
      if (startMode === 'interview') {
        if (trimmedIdea) {
          try {
            window.sessionStorage.setItem(`rancang.seed.${project.id}`, trimmedIdea);
          } catch {
            /* private mode */
          }
        }
        router.push(`/projects/${project.id}?mode=interview`);
      } else {
        router.push(`/projects/${project.id}?mode=documents&autostart=1`);
      }
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t('Gagal membuat proyek baru', 'Failed to create project'));
      setCreating(false);
      setLaunchModePending(null);
      setLaunchChoiceOpen(false);
    }
  }

  function applyTemplate(tpl: TemplateItem) {
    setSelectedTemplate(tpl);
    if (tpl.accentColor && /^#[0-9a-fA-F]{6}$/.test(tpl.accentColor)) {
      setAccent(tpl.accentColor);
    }
    // Fill only what is empty: a template must never erase the user's own words.
    if (!customTitle.trim()) {
      setCustomTitle(tpl.name);
    }
    if (!idea.trim()) {
      setIdea(
        t(
          `Saya ingin membangun ${tpl.name}: ${tpl.description}`,
          `I want to build ${tpl.name}: ${tpl.description}`,
        ),
      );
    }
    composerRef.current?.focus();
    toast({
      tone: 'info',
      title: t(`Template "${tpl.name}" dipilih`, `Template "${tpl.name}" selected`),
      description: t(
        'Sesuaikan ide di composer lalu tekan Mulai merancang.',
        'Adjust your idea in the composer then click Start designing.',
      ),
    });
  }

  async function loadMore() {
    const cursor = data?.pagination.nextCursor;
    if (!cursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const next = await api.get<ListResp>(query(cursor));
      setData((prev) =>
        prev
          ? {
              projects: [
                ...prev.projects,
                ...next.projects.filter((p) => !prev.projects.some((ex) => ex.id === p.id)),
              ],
              counts: next.counts,
              pagination: next.pagination,
            }
          : next,
      );
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t('Gagal memuat proyek berikutnya', 'Failed to load more projects'));
    } finally {
      setLoadingMore(false);
    }
  }

  async function toggleArchive(p: Project) {
    try {
      await api.patch(
        `/projects/${p.id}`,
        p.status === 'archived' ? { restore: true } : { status: 'archived' },
      );
      toast({
        tone: 'info',
        title:
          p.status === 'archived'
            ? t(`"${p.name}" dipulihkan`, `"${p.name}" restored`)
            : t(`"${p.name}" diarsipkan`, `"${p.name}" archived`),
      });
      setRefreshTick((tick) => tick + 1);
    } catch (e) {
      toast({
        tone: 'error',
        title: t('Gagal mengubah status arsip', 'Failed to update archive status'),
        description: e instanceof ApiError ? e.message : undefined,
      });
    }
  }

  async function deleteProject(p: Project) {
    setDeleting(true);
    setDelError(null);
    try {
      await api.delete(`/projects/${p.id}?hard=1`);
      setConfirmDel(null);
      toast({
        tone: 'info',
        title: t(`Proyek "${p.name}" dihapus permanen`, `Project "${p.name}" permanently deleted`),
      });
      setRefreshTick((tick) => tick + 1);
    } catch (e) {
      setDelError(e instanceof ApiError ? e.message : t('Gagal menghapus proyek', 'Failed to delete project'));
    } finally {
      setDeleting(false);
    }
  }

  const cards = useMemo(() => data?.projects ?? [], [data]);
  const filtered = q.trim().length > 0 || status !== 'all';

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-6 sm:space-y-14 sm:px-8 sm:py-10">
      <section
        aria-labelledby="studio-heading"
        className="grid gap-6 lg:grid-cols-[minmax(14rem,1fr)_minmax(0,2.25fr)] lg:grid-rows-[auto_1fr] lg:items-start lg:gap-x-8 xl:gap-x-12"
      >
        <div className="space-y-3 border-t-2 border-accent pt-4 lg:pt-6">
          <h1
            id="studio-heading"
            className="max-w-[20ch] text-balance text-[clamp(1.8rem,3vw,2.7rem)] font-medium leading-[1.1] tracking-[-0.035em]"
          >
            {t('Mulai spesifikasi baru', 'Start a new specification')}
          </h1>
          <p className="max-w-2xl text-[14.5px] leading-relaxed text-ink-2">
            {t(
              'Tulis ide aplikasimu, atau pilih template di bawah untuk mulai.',
              'Describe your app idea, or start with a template below.',
            )}{' '}
            <Link
              href="/docs#panduan-prd"
              className="font-medium text-accent-ink underline decoration-accent/40 underline-offset-4 hover:decoration-accent"
            >
              {t('Pelajari PRD dan lima dokumen pendukung.', 'Learn about PRD and the five core documents.')}
            </Link>
          </p>
        </div>

        <div className="min-w-0 space-y-4 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          {hasModel === false && (
            <div
              role="status"
              className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-warn/30 bg-warn-soft px-4 py-3 text-sm"
            >
              <span className="flex items-start gap-2.5 text-ink">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warn" aria-hidden="true" />
                <span>
                  {t(
                    'Belum ada model AI terhubung. Tanpa model, wawancara tidak bisa berjalan dan proyek akan berhenti di tengah jalan.',
                    'No AI model is connected yet. Without a model, interviews and document generation cannot run.',
                  )}
                </span>
              </span>
              <Link
                href="/models"
                className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-[13px] font-medium text-white transition-colors hover:bg-accent-hover"
              >
                {t('Hubungkan model', 'Connect model')}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              requestLaunch();
            }}
            className="space-y-5 rounded-xl border border-line bg-surface p-4 sm:space-y-6 sm:p-6"
          >
            {selectedTemplate && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-accent-soft/70 px-3.5 py-2 text-xs">
                <span className="flex items-center gap-2 font-medium text-accent-ink">
                  <TemplateIcon category={selectedTemplate.category} />
                  <span>
                    {t('Template aktif:', 'Active template:')} {selectedTemplate.name}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedTemplate(null)}
                  aria-label={t('Hapus pilihan template', 'Clear template selection')}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-md text-accent-ink hover:bg-accent/15 sm:h-8 sm:w-8"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="qs-title" className="block text-sm font-medium text-ink-2">
                {t('Judul proyek', 'Project title')}{' '}
                <span className="font-normal text-ink-3">
                  {t('(otomatis jika kosong)', '(auto-generated if empty)')}
                </span>
              </label>
              <input
                id="qs-title"
                maxLength={120}
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder={t('Contoh: Kasir Bengkel Maju', 'e.g. Auto Repair Shop POS')}
                className="w-full min-h-11 rounded-lg border border-line-strong bg-canvas/70 px-3.5 py-2 text-sm text-ink placeholder:text-ink-3 transition-colors focus:border-accent"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="quick-start-idea" className="block text-sm font-medium text-ink-2">
                {t('Detail proyek', 'Project details')}
              </label>
              <textarea
                id="quick-start-idea"
                ref={composerRef}
                rows={3}
                maxLength={2000}
                value={idea}
                onChange={(e) => setIdea(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                    e.preventDefault();
                    requestLaunch();
                  }
                }}
                placeholder={t(
                  'Contoh: Aplikasi kasir dan antrean servis untuk bengkel motor, dipakai 2 mekanik dan 1 admin, dengan nota kirim ke WhatsApp...',
                  'e.g. POS and service queue app for a motorcycle workshop, used by 2 mechanics and 1 admin, sending receipts via WhatsApp...',
                )}
                className="w-full resize-none rounded-lg border border-line-strong bg-canvas/70 px-3.5 py-3 text-sm leading-relaxed text-ink placeholder:text-ink-3 transition-colors focus:border-accent"
              />
            </div>

            <fieldset className="space-y-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <legend className="text-xs font-medium text-ink-2">
                  {t('Dokumen ini akan dipakai untuk apa?', 'What will these documents be used for?')}
                  <span className="ml-1 font-normal text-ink-3">{t('(opsional)', '(optional)')}</span>
                </legend>
                <button
                  type="button"
                  onClick={() => setPurposeHelpOpen(true)}
                  className="inline-flex min-h-11 sm:min-h-9 items-center gap-1 rounded-md px-2 text-xs font-medium text-accent-ink underline decoration-accent/40 underline-offset-4 hover:decoration-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                >
                  {t('Bantu pilih', 'Help me choose')}
                </button>
              </div>
              <div className="grid gap-1 rounded-md border border-line bg-sidebar p-1 min-[700px]:grid-cols-3">
                {purposeOptions.map((opt) => {
                  const active = purpose === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setPurpose(active ? null : opt.value)}
                      className={cn(
                        'min-h-11 rounded-md px-3 py-2 text-left transition-colors',
                        active
                          ? 'bg-surface text-ink ring-1 ring-accent/40'
                          : 'text-ink-2 hover:bg-surface/50 hover:text-ink',
                      )}
                    >
                      <span className="flex items-center gap-1.5 text-[13px] font-medium">
                        {active && (
                          <span
                            aria-hidden="true"
                            className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent"
                          />
                        )}
                        <span className={active ? 'text-accent-ink' : 'text-ink'}>{opt.label}</span>
                      </span>
                      <span className="mt-0.5 block text-[11.5px] leading-snug text-ink-3">
                        {opt.hint}
                      </span>
                    </button>
                  );
                })}
              </div>
              {purpose && (
                <p className="text-[11.5px] text-ink-3">
                  {t('Dipilih:', 'Selected:')}{' '}
                  <span className="font-medium text-ink-2">{getPurposeLabel(purpose, locale)}</span>.{' '}
                  {t('Klik lagi untuk membatalkan.', 'Click again to clear.')}
                </p>
              )}
            </fieldset>

            <fieldset className="space-y-2">
              <legend className="text-xs font-medium text-ink-2">
                {t('Target database', 'Target database')}
                <span className="ml-1 font-normal text-ink-3">
                  {t('(opsional, otomatis jika kosong)', '(optional, auto if empty)')}
                </span>
              </legend>
              <div className="grid grid-cols-2 gap-1 rounded-md border border-line bg-sidebar p-1 min-[700px]:grid-cols-4">
                {(['postgresql', 'mysql', 'sqlite', 'prisma'] as DatabaseEngine[]).map((engine) => {
                  const active = databaseEngine === engine;
                  const subtitle =
                    engine === 'postgresql'
                      ? 'SQL · JSONB'
                      : engine === 'mysql'
                        ? 'InnoDB · SQL'
                        : engine === 'sqlite'
                          ? t('Ringan · file/libSQL', 'Lightweight · libSQL')
                          : 'ORM · schema.prisma';
                  return (
                    <button
                      key={engine}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setDatabaseEngine(active ? null : engine)}
                      className={cn(
                        'min-h-11 rounded-md px-2.5 py-2 text-left transition-colors sm:min-h-10 sm:px-3 sm:py-1.5',
                        active
                          ? 'bg-surface text-ink ring-1 ring-accent/40'
                          : 'text-ink-2 hover:bg-surface/50 hover:text-ink',
                      )}
                    >
                      <span className="flex items-center gap-1.5 text-[13px] font-medium">
                        {active && (
                          <span
                            aria-hidden="true"
                            className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent"
                          />
                        )}
                        <span className={active ? 'text-accent-ink' : 'text-ink'}>
                          {DATABASE_ENGINE_LABEL[engine]}
                        </span>
                      </span>
                      <span className="block font-mono text-[10.5px] text-ink-3">{subtitle}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            {showOptions && (
              <div className="rounded-lg bg-sidebar/70 px-4 py-3">
                <div className="space-y-1.5">
                  <span className="block text-xs font-medium text-ink-2">
                    {t('Warna penanda kartu', 'Card accent color')}
                  </span>
                  <div
                    className="flex flex-wrap items-center gap-2 pt-0.5"
                    role="radiogroup"
                    aria-label={t('Warna penanda', 'Accent color')}
                  >
                    {ACCENTS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        role="radio"
                        aria-checked={accent === c}
                        aria-label={t(`Warna ${c}`, `Color ${c}`)}
                        onClick={() => setAccent(c)}
                        className={cn(
                          'flex h-9 w-9 items-center justify-center rounded-lg border transition-transform',
                          accent === c
                            ? 'border-ink scale-105 bg-surface'
                            : 'border-transparent bg-surface/50 hover:border-line-strong',
                        )}
                      >
                        <span
                          aria-hidden="true"
                          className="h-4 w-4 rounded-full"
                          style={{ backgroundColor: c }}
                        />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div className="flex flex-col gap-3 border-t border-line/70 pt-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                <AiOutputLangPicker />
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setShowOptions((v) => !v)}
                  aria-expanded={showOptions}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {showOptions
                      ? t('Sembunyikan warna', 'Hide color')
                      : t('Warna kartu', 'Card color')}
                  </span>
                </Button>
                <span className="hidden xl:inline text-xs text-ink-3">
                  {t('Ctrl/Cmd+Enter untuk mulai', 'Ctrl/Cmd+Enter to start')}
                </span>
              </div>

              <Button
                type="submit"
                variant="primary"
                className="min-h-11 w-full justify-center sm:min-h-10 sm:w-auto"
                disabled={creating || (!idea.trim() && !customTitle.trim() && !selectedTemplate)}
              >
                <span>
                  {creating
                    ? t('Menyiapkan ruang kerja...', 'Preparing workspace...')
                    : t('Mulai merancang', 'Start designing')}
                </span>
                {!creating && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
              </Button>
            </div>
          </form>
        </div>

        <section aria-labelledby="templates-heading" className="min-w-0 space-y-3 lg:col-start-1 lg:row-start-2">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <h2 id="templates-heading" className="text-sm font-semibold text-ink">
              {t('Mulai dari template', 'Start from a template')}
            </h2>
            {templatesLoaded && (
              <span className="font-mono text-xs text-ink-3">
                {t(`${templates.length} titik awal`, `${templates.length} starters`)}
              </span>
            )}
          </div>

          {!templatesLoaded ? (
            <div className="grid gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-1">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-24 bg-surface animate-pulse" />
              ))}
            </div>
          ) : templates.length === 0 ? (
            <p className="text-xs text-ink-3">
              {t('Belum ada template tersimpan.', 'No templates saved yet.')}
            </p>
          ) : (
            <div className="grid gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-1">
              {templates.map((tpl) => {
                const isSelected = selectedTemplate?.id === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => applyTemplate(tpl)}
                    aria-pressed={isSelected}
                    className={cn(
                      'group relative flex min-w-0 flex-col justify-between px-4 py-3.5 text-left transition-colors',
                      isSelected ? 'bg-accent-soft/45' : 'bg-surface hover:bg-subtle/60',
                    )}
                  >
                    {isSelected && (
                      <span
                        aria-hidden="true"
                        className="absolute left-0 top-3 bottom-3 w-[2.5px] rounded-r-full bg-accent"
                      />
                    )}
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                        <h3
                          className={cn(
                            'text-sm font-semibold transition-colors',
                            isSelected ? 'text-accent-ink' : 'text-ink group-hover:text-accent-ink',
                          )}
                        >
                          {tpl.name}
                        </h3>
                        <span className="shrink-0 text-[11.5px] text-ink-3">
                          {categoryLabel[tpl.category] ?? tpl.category}
                        </span>
                      </div>
                      <p className="line-clamp-2 text-xs leading-relaxed text-ink-2">
                        {tpl.description}
                      </p>
                    </div>
                    {tpl.baselineAssumptions.length > 0 && (
                      <p className="mt-2 truncate font-mono text-[11px] text-ink-3">
                        {tpl.baselineAssumptions.slice(0, 2).join(' · ')}
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </section>

      {/* Existing Projects */}
      <section aria-labelledby="projects-heading" className="space-y-5 border-t border-line pt-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="projects-heading" className="text-xl font-semibold tracking-tight text-ink">
            {t('Proyekmu', 'Your projects')}
          </h2>

          <div className="flex flex-col gap-2.5 w-full sm:w-auto sm:flex-row sm:items-center">
            <div className="relative flex-1 sm:w-64 sm:flex-none">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3"
                aria-hidden="true"
              />
              <input
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={t('Cari proyek...', 'Search projects...')}
                aria-label={t('Cari proyek', 'Search projects')}
                className="w-full min-h-11 sm:min-h-10 rounded-lg border border-line-strong bg-surface pl-9 pr-3 py-1.5 text-sm text-ink placeholder:text-ink-3 transition-colors focus:border-accent"
              />
            </div>

            <label className="inline-flex w-full items-center gap-2 text-xs text-ink-2 sm:w-auto">
              <span className="sr-only">{t('Urutkan proyek', 'Sort projects')}</span>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as SortKey)}
                aria-label={t('Urutkan proyek', 'Sort projects')}
                className="min-h-11 w-full rounded-lg border border-line-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink transition-colors focus:border-accent sm:min-h-10 sm:w-auto"
              >
                {sorts.map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {/* Status Filter Chips */}
        <div
          className="flex flex-nowrap gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:gap-1 sm:overflow-visible sm:pb-0"
          role="group"
          aria-label={t('Saring berdasarkan status', 'Filter by status')}
        >
          {filters.map((f) => {
            const count = data?.counts[f.key === 'all' ? 'all' : f.key];
            const active = status === f.key;
            return (
              <button
                key={f.key}
                type="button"
                aria-pressed={active}
                onClick={() => setStatus(f.key)}
                className={cn(
                  'inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium transition-colors sm:min-h-9',
                  active ? 'bg-ink text-canvas' : 'text-ink-2 hover:bg-subtle hover:text-ink',
                )}
              >
                <span>{f.label}</span>
                {data && (
                  <span
                    className={cn(
                      'font-mono text-[11px]',
                      active ? 'opacity-80' : 'text-ink-3',
                    )}
                  >
                    {count ?? 0}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-danger/35 bg-danger-soft px-4 py-3 text-sm text-danger-ink"
          >
            {error}
          </div>
        )}

        {!data && !error && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-40 rounded-xl border border-line bg-surface animate-pulse" />
            ))}
          </div>
        )}

        {data && cards.length === 0 && (
          <div className="rounded-xl border border-dashed border-line-strong bg-surface/50 px-6 py-10 text-center">
            <FolderOpen className="mx-auto h-7 w-7 text-ink-3" aria-hidden="true" />
            <h3 className="mt-3 text-base font-semibold text-ink">
              {filtered
                ? t('Tidak ada proyek yang cocok.', 'No matching projects.')
                : t('Belum ada proyek di Studio.', 'No projects in Studio yet.')}
            </h3>
            <p className="mx-auto mt-1 max-w-md text-sm text-ink-2">
              {filtered
                ? t(
                    'Coba kata kunci lain atau kembalikan saringan ke Semua.',
                    'Try another keyword or reset the status filter to All.',
                  )
                : t(
                    'Tulis satu kalimat ide di composer atas atau pilih salah satu template untuk memulai proyek pertamamu.',
                    'Write a one-sentence idea in the composer above or choose a template to start your first project.',
                  )}
            </p>
            {filtered && (
              <div className="mt-4">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setQ('');
                    setStatus('all');
                  }}
                >
                  {t('Tampilkan semua proyek', 'Show all projects')}
                </Button>
              </div>
            )}
          </div>
        )}

        {cards.length > 0 && (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {cards.map((p) => {
              const docTotal = p.docsTotal || 6;
              return (
                <li key={p.id} className="group relative">
                  <Link
                    href={`/projects/${p.id}`}
                    className="flex h-full flex-col justify-between rounded-xl border border-line bg-surface/85 p-5 transition-colors hover:border-line-strong hover:bg-surface"
                  >
                    <div className="space-y-1.5 pr-8">
                      <div className="flex items-center gap-2">
                        <span
                          aria-hidden="true"
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: p.accentColor }}
                        />
                        <h3 className="line-clamp-1 text-[15.5px] font-semibold text-ink transition-colors group-hover:text-accent-ink">
                          {p.name}
                        </h3>
                      </div>
                      {(p.purpose || p.databaseEngine) && (
                        <p className="text-[11.5px] font-medium text-ink-3">
                          {[
                            p.purpose ? getPurposeLabel(p.purpose, locale) : null,
                            p.databaseEngine ? DATABASE_ENGINE_LABEL[p.databaseEngine] : null,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      )}
                      <p className="line-clamp-2 text-[13px] leading-relaxed text-ink-2">
                        {p.description ?? t('Belum ada deskripsi proyek.', 'No project description yet.')}
                      </p>
                    </div>

                    <div className="mt-5 space-y-3">
                      <div
                        className="flex items-center justify-between gap-2"
                        title={t(
                          `${p.docsReady} dari ${docTotal} dokumen siap`,
                          `${p.docsReady} of ${docTotal} documents ready`,
                        )}
                      >
                        <div className="flex items-center gap-1" aria-hidden="true">
                          {Array.from({ length: docTotal }, (_, idx) => (
                            <span
                              key={idx}
                              className={cn(
                                'h-1.5 w-4 rounded-full',
                                idx < p.docsReady ? 'bg-ready' : 'bg-subtle',
                              )}
                            />
                          ))}
                        </div>
                        <span className="font-mono text-[11px] text-ink-3">
                          {p.docsReady}/{docTotal} {t('dok', 'docs')}
                        </span>
                      </div>

                      <div className="flex items-center justify-between border-t border-line/70 pt-3">
                        <Badge
                          tone={
                            p.status === 'ready'
                              ? 'ready'
                              : p.status === 'interviewing' || p.status === 'generating'
                                ? 'live'
                                : 'neutral'
                          }
                          dot
                        >
                          {statusLabel[p.status]}
                        </Badge>
                        <span className="font-mono text-[11px] text-ink-3">
                          {formatTimeAgo(p.updatedAt, locale)}
                        </span>
                      </div>
                    </div>
                  </Link>

                  {/* Overflow menu positioned outside Link for valid HTML */}
                  <div className="absolute right-3 top-3">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button
                          type="button"
                          aria-label={t(`Opsi untuk ${p.name}`, `Options for ${p.name}`)}
                          className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-ink-3 transition-colors hover:bg-subtle hover:text-ink"
                        >
                          <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onSelect={() => void toggleArchive(p)}>
                          {p.status === 'archived' ? (
                            <>
                              <ArchiveRestore className="h-3.5 w-3.5 text-ink-3" aria-hidden="true" />
                              <span>{t('Pulihkan proyek', 'Restore project')}</span>
                            </>
                          ) : (
                            <>
                              <Archive className="h-3.5 w-3.5 text-ink-3" aria-hidden="true" />
                              <span>{t('Arsipkan', 'Archive')}</span>
                            </>
                          )}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          tone="danger"
                          onSelect={() => {
                            setDelError(null);
                            setConfirmDel(p);
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{t('Hapus permanen', 'Delete permanently')}</span>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {data?.pagination.nextCursor && (
          <div className="flex items-center justify-center gap-3 pt-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void loadMore()}
              disabled={loadingMore}
            >
              {loadingMore ? t('Memuat...', 'Loading...') : t('Muat lebih banyak', 'Load more')}
            </Button>
            <span className="font-mono text-xs text-ink-3">
              {t(`${cards.length} dari ${data.pagination.total}`, `${cards.length} of ${data.pagination.total}`)}
            </span>
          </div>
        )}
      </section>

      {/* Launch mode dialog: interview vs direct generation */}
      <Dialog
        open={launchChoiceOpen}
        onOpenChange={(open) => {
          if (!creating) setLaunchChoiceOpen(open);
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{t('Bagaimana kamu ingin memulai?', 'How would you like to start?')}</DialogTitle>
            <DialogDescription>
              {idea.trim().length >= 160
                ? t(
                    'Detail proyekmu sudah cukup lengkap. Kamu bisa langsung membuat 6 dokumen, atau tetap wawancara dulu jika ingin menggali edge case lebih dalam.',
                    'Your project brief is already detailed. You can generate all 6 documents immediately, or run a guided interview first to probe edge cases.',
                  )
                : t(
                    'Detail proyekmu masih ringkas. Wawancara singkat disarankan agar AI memahami alur, pengguna, dan batasan sebelum menulis 6 dokumen.',
                    'Your brief is still short. A quick guided interview is recommended so AI captures flows, actors, and constraints before drafting all 6 documents.',
                  )}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2.5">
            <button
              type="button"
              disabled={creating}
              onClick={() => void launchProject('interview')}
              className="flex w-full flex-col gap-1 rounded-xl border border-accent/40 bg-accent-soft/25 p-4 text-left transition-colors hover:border-accent hover:bg-accent-soft/40 disabled:opacity-50"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-ink">
                  {launchModePending === 'interview'
                    ? t('Menyiapkan wawancara...', 'Preparing interview...')
                    : t('Mulai wawancara dulu', 'Start with an interview')}
                </span>
                <Badge tone="live">{t('Disarankan', 'Recommended')}</Badge>
              </div>
              <p className="text-xs leading-relaxed text-ink-2">
                {t(
                  'AI mengajukan beberapa pertanyaan terarah untuk menggali kebutuhan dan keputusan penting sebelum menyusun 6 dokumen spesifikasi.',
                  'AI asks focused follow-up questions to uncover requirements and key decisions before drafting all 6 specification documents.',
                )}
              </p>
            </button>

            <button
              type="button"
              disabled={creating}
              onClick={() => void launchProject('direct')}
              className="flex w-full flex-col gap-1 rounded-xl border border-line bg-canvas/70 p-4 text-left transition-colors hover:border-line-strong hover:bg-subtle/60 disabled:opacity-50"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-ink">
                  {launchModePending === 'direct'
                    ? t('Menyiapkan 6 dokumen...', 'Preparing 6 documents...')
                    : t('Langsung buat 6 dokumen', 'Generate 6 documents directly')}
                </span>
                <span className="text-[11.5px] font-medium text-ink-3">
                  {t('Lewati wawancara', 'Skip interview')}
                </span>
              </div>
              <p className="text-xs leading-relaxed text-ink-2">
                {t(
                  'Cocok jika detail proyekmu sudah jelas. AI langsung menyusun 6 dokumen dari brief yang kamu tulis sambil menandai asumsi dan pertanyaan terbuka.',
                  'Ideal when your brief is already clear. AI drafts all 6 documents straight from your prompt while flagging assumptions and open questions.',
                )}
              </p>
            </button>
          </div>

          <DialogFooter>
            <Button variant="ghost" disabled={creating} onClick={() => setLaunchChoiceOpen(false)}>
              {t('Kembali sunting detail', 'Back to edit details')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Purpose explainer dialog */}
      <Dialog open={purposeHelpOpen} onOpenChange={setPurposeHelpOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {t('Mau dipakai untuk apa dokumennya?', 'What will these documents be used for?')}
            </DialogTitle>
            <DialogDescription>
              {t(
                'Pilihan ini mengubah apa yang ditanyakan saat wawancara dan apa yang ditekankan di dokumen. Bisa diubah kapan saja setelah proyek dibuat.',
                'This choice tunes interview questions and document emphasis. You can change it anytime after creating the project.',
              )}
            </DialogDescription>
          </DialogHeader>
          <ul className="space-y-3">
            {purposeOptions.map((opt) => (
              <li key={opt.value} className="rounded-lg border border-line p-3">
                <p className="text-sm font-medium text-ink">{opt.label}</p>
                <p className="mt-1 text-xs leading-relaxed text-ink-2">{opt.hint}</p>
              </li>
            ))}
          </ul>
          <p className="text-xs leading-relaxed text-ink-2">
            {t(
              'Tidak yakin? Lewati saja. Tanpa pilihan, alur wawancara berjalan seperti biasa dan dokumen ditulis netral.',
              'Not sure? Leave it unselected. Interviews run normally and documents stay balanced.',
            )}
          </p>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setPurposeHelpOpen(false)}>
              {t('Tutup', 'Close')}
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                setPurpose('ai_agent');
                setPurposeHelpOpen(false);
              }}
            >
              {t('Pakai untuk AI agent', 'Use for AI agent')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Permanent delete confirmation dialog */}
      <Dialog open={Boolean(confirmDel)} onOpenChange={(o) => !o && !deleting && setConfirmDel(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {t(`Hapus "${confirmDel?.name}"?`, `Delete "${confirmDel?.name}"?`)}
            </DialogTitle>
            <DialogDescription>
              {t(
                'Seluruh wawancara, dokumen, riwayat versi, dan wireframe milik proyek ini akan dihapus permanen. Jika hanya ingin menyembunyikannya, gunakan opsi Arsipkan.',
                'All interviews, documents, version history, and wireframes for this project will be permanently deleted. Use Archive if you only want to hide it.',
              )}
            </DialogDescription>
          </DialogHeader>
          {delError && (
            <div
              role="alert"
              className="rounded-lg border border-danger/35 bg-danger-soft px-3 py-2 text-xs text-danger-ink"
            >
              {delError}
            </div>
          )}
          <DialogFooter>
            <Button variant="ghost" disabled={deleting} onClick={() => setConfirmDel(null)}>
              {t('Batal', 'Cancel')}
            </Button>
            <Button
              variant="danger"
              disabled={deleting}
              onClick={() => confirmDel && void deleteProject(confirmDel)}
            >
              {deleting ? t('Menghapus...', 'Deleting...') : t('Hapus permanen', 'Delete permanently')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
