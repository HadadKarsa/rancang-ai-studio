'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  AlertTriangle,
  Archive,
  ArchiveRestore,
  ArrowRight,
  Building2,
  ChevronDown,
  FolderOpen,
  Layers,
  LayoutDashboard,
  MoreHorizontal,
  Search,
  SlidersHorizontal,
  Store,
  Terminal,
  Trash2,
  X,
} from 'lucide-react';
import { api, ApiError } from '@/lib/client/api';
import { isByokSessionReady } from '@/lib/client/byokSession';
import { useAppShell } from '@/components/AppShellContext';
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

const ACCENTS = ['#1D4ED8', '#0F766E', '#0284C7', '#4F46E5', '#D97706', '#334155'];

function TemplateIcon({ category }: { category: string }) {
  if (category === 'saas') return <Building2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
  if (category === 'marketplace') return <Store className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
  if (category === 'ai') return <Terminal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
  if (category === 'internal') return <LayoutDashboard className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
  return <Layers className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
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
  const { refreshProjects, composerFocusTick } = useAppShell();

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

  // Composer state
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

  // Model readiness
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

  const focusComposer = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    window.setTimeout(() => composerRef.current?.focus(), 120);
  }, []);

  useEffect(() => {
    if (composerFocusTick > 0) {
      focusComposer();
    }
  }, [composerFocusTick, focusComposer]);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('new') === '1') {
        focusComposer();
        params.delete('new');
        const nextQuery = params.toString();
        window.history.replaceState(
          null,
          '',
          nextQuery ? `${window.location.pathname}?${nextQuery}` : window.location.pathname,
        );
      }
    } catch {
      /* ignore */
    }
  }, [focusComposer]);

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
          if (!stale) {
            setError(
              e instanceof ApiError ? e.message : t('Gagal memuat proyek', 'Failed to load projects'),
            );
          }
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

      refreshProjects();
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
      setError(
        e instanceof ApiError
          ? e.message
          : t('Gagal memuat proyek berikutnya', 'Failed to load more projects'),
      );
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
      refreshProjects();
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
      refreshProjects();
    } catch (e) {
      setDelError(e instanceof ApiError ? e.message : t('Gagal menghapus proyek', 'Failed to delete project'));
    } finally {
      setDeleting(false);
    }
  }

  const cards = useMemo(() => data?.projects ?? [], [data]);
  const filtered = q.trim().length > 0 || status !== 'all';
  const activeOptionCount =
    (customTitle.trim() ? 1 : 0) + (purpose ? 1 : 0) + (databaseEngine ? 1 : 0);

  return (
    <div className="mx-auto max-w-5xl space-y-10 px-4 py-6 sm:space-y-12 sm:px-8 sm:py-10">
      {/* Calm Single-Column Composer + Templates */}
      <section aria-labelledby="studio-heading" className="space-y-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1
              id="studio-heading"
              className="font-editorial text-balance text-[clamp(2rem,3.6vw,2.85rem)] font-normal leading-[1.08] tracking-[-0.03em] text-ink"
            >
              {t('Mau merancang apa hari ini?', 'What are we designing today?')}
            </h1>
            <p className="mt-1.5 text-[14.5px] leading-relaxed text-ink-2">
              {t(
                'Tulis satu ide aplikasi. Studio membantu menyusun enam dokumen teknis yang saling terhubung.',
                'Describe one app idea. The Studio turns it into six cross-referenced technical specs.',
              )}
            </p>
          </div>
          <Link
            href="/docs#panduan-prd"
            className="inline-flex shrink-0 items-center text-[13.5px] font-medium text-accent-ink underline decoration-accent/40 underline-offset-4 hover:decoration-accent"
          >
            {t('Pelajari 6 dokumen inti', 'Learn the 6 core documents')}
          </Link>
        </div>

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
          className="rr-composer-frame overflow-hidden rounded-3xl border border-line bg-surface transition-all"
        >
          {selectedTemplate && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-accent-soft/55 px-4 py-2.5 text-xs sm:px-5">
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
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-accent-ink hover:bg-accent/15"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          <div className="p-4 sm:p-5">
            <label htmlFor="quick-start-idea" className="sr-only">
              {t('Detail ide aplikasi', 'App idea details')}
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
              className="w-full resize-none bg-transparent text-[15px] leading-relaxed text-ink placeholder:text-ink-3 focus:outline-none"
            />
          </div>

          {/* Collapsible Opsi proyek drawer */}
          {showOptions && (
            <div
              id="studio-project-options"
              className="space-y-5 border-t border-line bg-sidebar/45 px-4 py-4 sm:px-5 sm:py-5"
            >
              <div className="space-y-1.5">
                <label htmlFor="qs-title" className="block text-xs font-medium text-ink-2">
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
                  className="min-h-10 w-full rounded-lg border border-line bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-ink-3 transition-colors focus:border-accent"
                />
              </div>

              <fieldset className="space-y-2">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <legend className="text-xs font-medium text-ink-2">
                    {t('Dokumen ini akan dipakai untuk apa?', 'What will these documents be used for?')}
                    <span className="ml-1 font-normal text-ink-3">{t('(opsional)', '(optional)')}</span>
                  </legend>
                  <button
                    type="button"
                    onClick={() => setPurposeHelpOpen(true)}
                    className="inline-flex min-h-8 items-center gap-1 rounded-md px-2 text-xs font-medium text-accent-ink underline decoration-accent/40 underline-offset-4 hover:decoration-accent"
                  >
                    {t('Bantu pilih', 'Help me choose')}
                  </button>
                </div>
                <div className="grid gap-1.5 rounded-lg border border-line bg-surface p-1 min-[700px]:grid-cols-3">
                  {purposeOptions.map((opt) => {
                    const active = purpose === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setPurpose(active ? null : opt.value)}
                        className={cn(
                          'min-h-10 rounded-md px-3 py-2 text-left transition-colors',
                          active
                            ? 'bg-accent-soft/55 text-ink ring-1 ring-accent/40'
                            : 'text-ink-2 hover:bg-subtle/60 hover:text-ink',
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
              </fieldset>

              <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
                <fieldset className="space-y-2">
                  <legend className="text-xs font-medium text-ink-2">
                    {t('Target database', 'Target database')}
                    <span className="ml-1 font-normal text-ink-3">
                      {t('(opsional, otomatis jika kosong)', '(optional, auto if empty)')}
                    </span>
                  </legend>
                  <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-line bg-surface p-1 sm:grid-cols-4">
                    {(['postgresql', 'mysql', 'sqlite', 'prisma'] as DatabaseEngine[]).map((engine) => {
                      const active = databaseEngine === engine;
                      const subtitle =
                        engine === 'postgresql'
                          ? 'SQL · JSONB'
                          : engine === 'mysql'
                            ? 'InnoDB · SQL'
                            : engine === 'sqlite'
                              ? t('Ringan · libSQL', 'Light · libSQL')
                              : 'ORM · Prisma';
                      return (
                        <button
                          key={engine}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setDatabaseEngine(active ? null : engine)}
                          className={cn(
                            'min-h-10 rounded-md px-2.5 py-1.5 text-left transition-colors',
                            active
                              ? 'bg-accent-soft/55 text-ink ring-1 ring-accent/40'
                              : 'text-ink-2 hover:bg-subtle/60 hover:text-ink',
                          )}
                        >
                          <span className="flex items-center gap-1.5 text-[12.5px] font-medium">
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
                          <span className="block font-mono text-[10px] text-ink-3">{subtitle}</span>
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                <div className="space-y-2">
                  <span className="block text-xs font-medium text-ink-2">
                    {t('Warna kartu', 'Card color')}
                  </span>
                  <div
                    className="flex items-center gap-1.5"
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
                          'flex h-8 w-8 items-center justify-center rounded-lg border transition-transform',
                          accent === c
                            ? 'scale-105 border-ink bg-surface'
                            : 'border-transparent bg-surface/60 hover:border-line-strong',
                        )}
                      >
                        <span
                          aria-hidden="true"
                          className="h-3.5 w-3.5 rounded-full"
                          style={{ backgroundColor: c }}
                        />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Bottom Composer Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-line/70 bg-canvas/45 px-4 py-3 sm:px-5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                aria-expanded={showOptions}
                aria-controls="studio-project-options"
                onClick={() => setShowOptions((v) => !v)}
                className={cn(
                  'rr-btn inline-flex min-h-9 items-center gap-2 rounded-lg border px-3 text-xs font-medium transition-colors',
                  showOptions
                    ? 'border-accent/45 bg-accent-soft/50 text-accent-ink'
                    : 'border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink',
                )}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('Opsi proyek', 'Project options')}</span>
                {activeOptionCount > 0 && (
                  <span className="rounded bg-accent-soft px-1.5 py-0.2 font-mono text-[10.5px] text-accent-ink">
                    {activeOptionCount}
                  </span>
                )}
                <ChevronDown
                  className={cn('h-3.5 w-3.5 transition-transform', showOptions && 'rotate-180')}
                  aria-hidden="true"
                />
              </button>

              {purpose && (
                <button
                  type="button"
                  onClick={() => setPurpose(null)}
                  title={t('Klik untuk hapus pilihan tujuan', 'Click to clear purpose')}
                  className="inline-flex min-h-8 items-center gap-1 rounded-md border border-line bg-surface px-2.5 text-[11.5px] font-medium text-ink-2 hover:border-line-strong hover:text-ink"
                >
                  <span>{getPurposeLabel(purpose, locale)}</span>
                  <X className="h-3 w-3 text-ink-3" aria-hidden="true" />
                </button>
              )}

              {databaseEngine && (
                <button
                  type="button"
                  onClick={() => setDatabaseEngine(null)}
                  title={t('Klik untuk hapus pilihan database', 'Click to clear database')}
                  className="inline-flex min-h-8 items-center gap-1 rounded-md border border-line bg-surface px-2.5 font-mono text-[11px] font-medium text-ink-2 hover:border-line-strong hover:text-ink"
                >
                  <span>{DATABASE_ENGINE_LABEL[databaseEngine]}</span>
                  <X className="h-3 w-3 text-ink-3" aria-hidden="true" />
                </button>
              )}

              <AiOutputLangPicker compact showLabel />
            </div>

            <div className="flex w-full items-center justify-end gap-3 sm:w-auto">
              <span className="hidden text-xs text-ink-3 lg:inline">
                {t('Ctrl/Cmd+Enter untuk mulai', 'Ctrl/Cmd+Enter to start')}
              </span>
              <Button
                type="submit"
                variant="primary"
                className="rr-cta-primary min-h-10 w-full justify-center rounded-full px-5 sm:w-auto"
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
          </div>
        </form>

        {/* Compact Quick-Start Templates Strip */}
        {(templatesLoaded ? templates.length > 0 : true) && (
          <div aria-labelledby="templates-heading" className="space-y-2 pt-1">
            <div className="flex items-center justify-between gap-2">
              <h2 id="templates-heading" className="text-xs font-medium text-ink-3">
                {t('Mulai cepat dari template', 'Quick-start templates')}
              </h2>
            </div>

            {!templatesLoaded ? (
              <div className="flex flex-wrap gap-2" aria-hidden="true">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="h-9 w-36 rounded-lg bg-subtle/70 animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
                {templates.map((tpl) => {
                  const isSelected = selectedTemplate?.id === tpl.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => applyTemplate(tpl)}
                      aria-pressed={isSelected}
                      title={tpl.description}
                      className={cn(
                        'rr-btn inline-flex min-h-9 shrink-0 items-center gap-2 rounded-lg border px-3 py-1.5 text-xs transition-colors',
                        isSelected
                          ? 'border-accent/55 bg-accent-soft/65 font-medium text-accent-ink'
                          : 'border-line bg-surface/75 text-ink-2 hover:border-line-strong hover:bg-surface hover:text-ink',
                      )}
                    >
                      <TemplateIcon category={tpl.category} />
                      <span>{tpl.name}</span>
                      <span className="font-mono text-[10.5px] opacity-65">
                        {categoryLabel[tpl.category] ?? tpl.category}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Existing Projects Near the Fold */}
      <section aria-labelledby="projects-heading" className="space-y-5 border-t border-line pt-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-baseline gap-2.5">
            <h2
              id="projects-heading"
              className="font-editorial text-2xl font-normal tracking-[-0.02em] text-ink sm:text-[26px]"
            >
              {t('Proyekmu', 'Your projects')}
            </h2>
            {data && (
              <span className="rounded-md bg-sidebar px-2 py-0.5 font-mono text-xs text-ink-3">
                {data.pagination.total}
              </span>
            )}
          </div>

          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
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
                className="min-h-10 w-full rounded-lg border border-line bg-surface pl-9 pr-3 py-1.5 text-sm text-ink placeholder:text-ink-3 transition-colors focus:border-accent"
              />
            </div>

            <label className="inline-flex w-full items-center gap-2 text-xs text-ink-2 sm:w-auto">
              <span className="sr-only">{t('Urutkan proyek', 'Sort projects')}</span>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as SortKey)}
                aria-label={t('Urutkan proyek', 'Sort projects')}
                className="min-h-10 w-full rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink transition-colors focus:border-accent sm:w-auto"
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
                  'inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-medium transition-colors',
                  active
                    ? 'bg-ink text-canvas'
                    : 'text-ink-2 hover:bg-subtle hover:text-ink',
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
              <div key={i} className="h-44 rounded-2xl border border-line bg-surface animate-pulse" />
            ))}
          </div>
        )}

        {data && cards.length === 0 && (
          <div className="rounded-2xl border border-dashed border-line-strong bg-surface/55 px-6 py-10 text-center">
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
                    className="flex h-full flex-col justify-between rounded-3xl border border-line bg-surface p-5 transition-all hover:-translate-y-0.5 hover:border-line-strong hover:shadow-panel"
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
                          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-ink-3 transition-colors hover:bg-subtle hover:text-ink"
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
