'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Menu,
  Moon,
  Search,
  SlidersHorizontal,
  Sun,
} from 'lucide-react';
import { Rail } from '@/components/Rail';
import { AppShellProvider, useAppShell } from '@/components/AppShellContext';
import { LanguageToggle } from '@/components/LanguageToggle';
import { useLocale } from '@/lib/i18n/LocaleProvider';
import {
  CommandPalette,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  useTheme,
  useToast,
} from '@/components/ui';
import { api } from '@/lib/client/api';
import {
  MODEL_CHANGED_EVENT,
  getByokSession,
  getManagedSelection,
  getModelSourceMode,
  saveByokSession,
  saveManagedSelection,
  type ByokSessionConfig,
  type ModelSourceMode,
} from '@/lib/client/byokSession';
import { cn } from '@/lib/cn';

interface ManagedPublic {
  enabled: boolean;
  source: 'owner' | 'env' | 'none';
  label: string;
  defaultModelId: string | null;
  models: string[];
}

export interface ShellUser {
  id: string;
  email: string;
  name: string;
  role: 'owner' | 'member';
}

function ShellInner({ children, initialUser }: { children: React.ReactNode; initialUser?: ShellUser }) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const { t } = useLocale();
  const { projectBreadcrumb, modelRefreshTick, refreshActiveModel } = useAppShell();
  const [mobileNavOpen, setMobileNavOpen] = React.useState(false);
  const [paletteOpen, setPaletteOpen] = React.useState(false);
  const projectId = pathname.match(/^\/projects\/([^/]+)/)?.[1];
  const isProjectRoute = Boolean(projectId);

  const [managed, setManaged] = React.useState<ManagedPublic | null>(null);
  const [byok, setByok] = React.useState<ByokSessionConfig | null>(null);
  const [sourceMode, setSourceMode] = React.useState<ModelSourceMode>('managed');
  const [selectedManagedModel, setSelectedManagedModel] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [loaded, setLoaded] = React.useState(false);
  const { toast } = useToast();

  React.useEffect(() => {
    let alive = true;
    setLoaded(false);
    const sessionByok = getByokSession();
    const activeMode = getModelSourceMode();
    const managedSel = getManagedSelection();
    setByok(sessionByok);
    setSourceMode(activeMode);

    api
      .get<{ managed: ManagedPublic }>('/settings/managed')
      .then((mgd) => {
        if (!alive) return;
        setManaged(mgd.managed);
        const managedList = mgd.managed?.models ?? [];
        const preferredManaged =
          managedSel?.modelId && (managedList.length === 0 || managedList.includes(managedSel.modelId))
            ? managedSel.modelId
            : mgd.managed?.defaultModelId || managedList[0] || '';
        setSelectedManagedModel(preferredManaged);
        if (
          activeMode === 'managed' &&
          mgd.managed?.enabled &&
          preferredManaged &&
          preferredManaged !== managedSel?.modelId
        ) {
          saveManagedSelection({
            modelId: preferredManaged,
            reasoningEffort: managedSel?.reasoningEffort ?? null,
          });
        }
        setLoaded(true);
      })
      .catch(() => {
        if (alive) {
          setManaged(null);
          setSelectedManagedModel('');
          setLoaded(true);
        }
      });
    return () => {
      alive = false;
    };
  }, [projectId, modelRefreshTick]);

  React.useEffect(() => {
    const onModelChanged = () => {
      setByok(getByokSession());
      setSourceMode(getModelSourceMode());
      const sel = getManagedSelection();
      if (sel?.modelId) setSelectedManagedModel(sel.modelId);
    };
    window.addEventListener(MODEL_CHANGED_EVENT, onModelChanged);
    return () => window.removeEventListener(MODEL_CHANGED_EVENT, onModelChanged);
  }, []);

  async function selectModel(kind: 'byok' | 'managed', modelId: string) {
    if (!modelId || busy) return;
    setBusy(true);
    try {
      if (kind === 'byok') {
        const current = getByokSession();
        if (!current) return;
        const updated: ByokSessionConfig = { ...current, modelId };
        saveByokSession(updated);
        setByok(updated);
        setSourceMode('byok');
        refreshActiveModel();
        toast({ tone: 'success', title: t(`Model sesi BYOK: ${modelId}`, `Session BYOK model: ${modelId}`) });
        return;
      }

      const prevSel = getManagedSelection();
      saveManagedSelection({ modelId, reasoningEffort: prevSel?.reasoningEffort ?? null });
      setSourceMode('managed');
      setSelectedManagedModel(modelId);
      refreshActiveModel();
      toast({ tone: 'success', title: t(`Model bawaan aktif: ${modelId}`, `Managed model active: ${modelId}`) });
    } catch {
      toast({ tone: 'error', title: t('Gagal mengganti model. Coba lagi.', 'Failed to switch model. Try again.') });
    } finally {
      setBusy(false);
    }
  }

  const byokModels = React.useMemo(() => {
    if (!byok) return [];
    return Array.from(new Set([byok.modelId, ...(byok.models ?? [])].filter(Boolean))).sort();
  }, [byok]);

  const managedModels = React.useMemo(() => {
    if (!managed?.enabled) return [];
    return Array.from(new Set(managed.models.filter(Boolean)));
  }, [managed]);

  const activeSelection = React.useMemo<{ kind: 'byok' | 'managed'; modelId: string } | null>(() => {
    if (sourceMode === 'byok' && byok?.modelId) {
      return { kind: 'byok', modelId: byok.modelId };
    }
    if (selectedManagedModel && managed?.enabled && managedModels.includes(selectedManagedModel)) {
      return { kind: 'managed', modelId: selectedManagedModel };
    }
    if (managed?.enabled && managedModels[0]) {
      return { kind: 'managed', modelId: managedModels[0] };
    }
    return null;
  }, [sourceMode, byok, managed, managedModels, selectedManagedModel]);

  const hasAnyModel = Boolean(byok?.modelId || (managed?.enabled && managedModels.length > 0));

  const routeLabels: Record<string, string> = {
    '/studio': 'Studio',
    '/library': 'Library',
    '/models': 'Models',
    '/profile': t('Profil', 'Profile'),
    '/docs': t('Dokumentasi', 'Documentation'),
  };
  const sectionLabel = isProjectRoute
    ? 'Studio'
    : routeLabels[pathname] ?? routeLabels[`/${pathname.split('/')[1] ?? ''}`] ?? 'Studio';

  return (
    <div className="flex min-h-screen w-full bg-canvas text-ink">
      <Rail
        mobileOpen={mobileNavOpen}
        onMobileClose={() => setMobileNavOpen(false)}
        user={initialUser}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-line bg-canvas/88 px-3 backdrop-blur-md sm:gap-3 sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label={t('Buka menu navigasi', 'Open navigation menu')}
              className="rr-btn inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-line bg-surface/80 px-2.5 text-sm font-medium text-ink transition-colors hover:border-line-strong hover:bg-surface md:hidden"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
              <span>Menu</span>
            </button>

            <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-sm">
              {isProjectRoute ? (
                <>
                  <Link
                    href="/studio"
                    className="hidden shrink-0 text-ink-2 transition-colors hover:text-ink sm:inline"
                  >
                    Studio
                  </Link>
                  <ChevronRight className="hidden h-3.5 w-3.5 shrink-0 text-ink-3 sm:inline" aria-hidden="true" />
                  <span className="truncate font-medium text-ink">
                    {projectBreadcrumb ?? t('Proyek', 'Project')}
                  </span>
                </>
              ) : (
                <span className="truncate font-medium text-ink">{sectionLabel}</span>
              )}
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {loaded && !hasAnyModel ? (
              <Link
                href="/models"
                className="rr-btn inline-flex min-h-10 items-center rounded-lg border border-line bg-surface/80 px-3 text-xs font-medium text-ink transition-colors hover:border-line-strong hover:bg-surface"
              >
                {t('Atur model', 'Set model')}
              </Link>
            ) : (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    disabled={!loaded || busy}
                    aria-label={t('Model untuk generasi berikutnya', 'Model for next generation')}
                    className="rr-btn inline-flex min-h-10 max-w-[44vw] cursor-pointer items-center gap-2 rounded-lg border border-line bg-surface/80 px-2.5 text-xs font-medium text-ink transition-colors hover:border-line-strong hover:bg-surface disabled:opacity-60 sm:max-w-56 sm:px-3"
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        'h-2 w-2 shrink-0 rounded-full',
                        activeSelection?.kind === 'byok' ? 'bg-accent' : 'bg-ready',
                      )}
                    />
                    {activeSelection?.kind === 'byok' && (
                      <span className="hidden shrink-0 rounded bg-accent-soft px-1.5 py-0.5 font-mono text-[10px] font-medium text-accent-ink sm:inline-flex">
                        BYOK
                      </span>
                    )}
                    <span className="truncate font-mono text-[12px] text-ink">
                      {!loaded
                        ? t('Memuat...', 'Loading...')
                        : activeSelection?.modelId ?? t('Pilih model', 'Select model')}
                    </span>
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-ink-3" aria-hidden="true" />
                  </button>
                </DropdownMenuTrigger>

                <DropdownMenuContent align="end" className="w-64">
                  {byok && byokModels.length > 0 && (
                    <>
                      <DropdownMenuLabel>{t('BYOK sesi', 'Session BYOK')}</DropdownMenuLabel>
                      {byokModels.map((model) => {
                        const isSelected =
                          activeSelection?.kind === 'byok' && activeSelection.modelId === model;
                        return (
                          <DropdownMenuItem
                            key={`byok-${model}`}
                            onSelect={() => void selectModel('byok', model)}
                            className="justify-between font-mono text-xs"
                          >
                            <span className="truncate">{model}</span>
                            {isSelected && (
                              <Check className="h-3.5 w-3.5 shrink-0 text-accent-ink" aria-hidden="true" />
                            )}
                          </DropdownMenuItem>
                        );
                      })}
                      {managed?.enabled && managedModels.length > 0 && <DropdownMenuSeparator />}
                    </>
                  )}

                  {managed?.enabled && managedModels.length > 0 && (
                    <>
                      <DropdownMenuLabel>
                        {t('Bawaan Rencang-Rancang', 'Managed Rencang-Rancang')}
                      </DropdownMenuLabel>
                      {managedModels.map((model) => {
                        const isSelected =
                          activeSelection?.kind === 'managed' && activeSelection.modelId === model;
                        return (
                          <DropdownMenuItem
                            key={`mgd-${model}`}
                            onSelect={() => void selectModel('managed', model)}
                            className="justify-between font-mono text-xs"
                          >
                            <span className="truncate">{model}</span>
                            {isSelected && (
                              <Check className="h-3.5 w-3.5 shrink-0 text-ready-ink" aria-hidden="true" />
                            )}
                          </DropdownMenuItem>
                        );
                      })}
                    </>
                  )}

                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => router.push('/models')} className="text-ink-2">
                    <SlidersHorizontal className="h-3.5 w-3.5 text-ink-3" aria-hidden="true" />
                    <span>{t('Kelola model & API key', 'Manage models & API keys')}</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}

            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label={t('Buka palet perintah (Ctrl+K)', 'Open command palette (Ctrl+K)')}
              className="rr-btn inline-flex h-10 w-10 cursor-pointer items-center justify-center gap-2 rounded-lg border border-line bg-surface/80 text-xs text-ink-2 transition-colors hover:border-line-strong hover:bg-surface hover:text-ink sm:w-auto sm:px-3"
            >
              <Search className="h-4 w-4 text-ink-3 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
              <span className="hidden md:inline">{t('Cari', 'Search')}</span>
              <kbd className="hidden items-center rounded border border-line bg-subtle px-1.5 py-0.5 font-mono text-[10.5px] text-ink-3 lg:inline-flex">
                ⌘K
              </kbd>
            </button>

            <LanguageToggle className="hidden sm:inline-flex" />

            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label={
                    theme === 'dark'
                      ? t('Beralih ke mode terang', 'Switch to light mode')
                      : t('Beralih ke mode gelap', 'Switch to dark mode')
                  }
                  className="rr-btn hidden h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-line bg-surface/80 text-ink-2 transition-colors hover:border-line-strong hover:bg-surface hover:text-ink sm:inline-flex"
                >
                  {theme === 'dark' ? (
                    <Sun className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Moon className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </TooltipTrigger>
              <TooltipContent>
                {theme === 'dark' ? t('Mode terang', 'Light mode') : t('Mode gelap', 'Dark mode')}
              </TooltipContent>
            </Tooltip>
          </div>
        </header>

        <main id="main-content" className="min-w-0 flex-1">
          {children}
        </main>
      </div>

      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
    </div>
  );
}

export function AppShell({
  children,
  initialUser,
}: {
  children: React.ReactNode;
  initialUser?: ShellUser;
}) {
  return (
    <AppShellProvider>
      <ShellInner initialUser={initialUser}>{children}</ShellInner>
    </AppShellProvider>
  );
}
