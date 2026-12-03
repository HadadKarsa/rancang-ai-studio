'use client';

import { APP_VERSION } from '@/lib/version';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import {
  FolderKanban,
  BookMarked,
  SlidersHorizontal,
  BookOpen,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
  Plus,
  X,
  Sun,
  Moon,
} from 'lucide-react';
import { api } from '@/lib/client/api';
import { clearByokSession } from '@/lib/client/byokSession';
import { useLocale } from '@/lib/i18n/LocaleProvider';
import { BrandMark } from '@/components/BrandMark';
import { LanguageToggle } from '@/components/LanguageToggle';
import { useAppShell } from '@/components/AppShellContext';
import { cn } from '@/lib/cn';
import { Tooltip, TooltipContent, TooltipTrigger, useTheme } from '@/components/ui';

interface NavGroup {
  label: string;
  items: {
    href: string;
    label: string;
    hint: string;
    icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
  }[];
}

interface RecentProject {
  id: string;
  name: string;
  status: string;
  accentColor: string;
  docsReady: number;
  docsTotal: number;
}

const STORE_KEY = 'rancang.rail.collapsed';

export interface RailUser {
  id: string;
  email: string;
  name: string;
  role: 'owner' | 'member';
}

export interface RailProps {
  mobileOpen?: boolean;
  onMobileClose?: () => void;
  user?: RailUser;
}

function getInitials(name?: string, email?: string): string {
  const source = (name || email || 'RR').trim();
  const parts = source.split(/[\s@._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]![0] ?? ''}${parts[1]![0] ?? ''}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function Rail({ mobileOpen = false, onMobileClose, user }: RailProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useLocale();
  const { theme, toggleTheme } = useTheme();
  const { projectsRefreshTick, requestNewProject } = useAppShell();
  const [signingOut, setSigningOut] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [recentProjects, setRecentProjects] = useState<RecentProject[] | null>(null);

  const primaryGroup: NavGroup = {
    label: t('Ruang kerja', 'Workspace'),
    items: [
      {
        href: '/studio',
        label: 'Studio',
        hint: t('Proyek dan wawancara', 'Projects and interviews'),
        icon: FolderKanban,
      },
      {
        href: '/library',
        label: 'Library',
        hint: t('Artefak yang disimpan', 'Saved artifacts'),
        icon: BookMarked,
      },
    ],
  };

  const settingsGroup: NavGroup = {
    label: t('Pengaturan', 'Settings'),
    items: [
      {
        href: '/models',
        label: 'Models',
        hint: t('Model dan kredensial', 'Models and credentials'),
        icon: SlidersHorizontal,
      },
      {
        href: '/docs',
        label: t('Dokumentasi', 'Documentation'),
        hint: t('Panduan memakai Rencang-Rancang', 'How to use Rencang-Rancang'),
        icon: BookOpen,
      },
    ],
  };

  useEffect(() => {
    try {
      setCollapsed(window.localStorage.getItem(STORE_KEY) === '1');
    } catch {
      /* ignore private mode */
    }
  }, []);

  useEffect(() => {
    let alive = true;
    api
      .get<{ projects: RecentProject[] }>('/projects?limit=5&sort=updated_at&order=desc')
      .then((res) => {
        if (!alive) return;
        const activeList = (res.projects ?? []).filter((p) => p.status !== 'archived').slice(0, 5);
        setRecentProjects(activeList);
      })
      .catch(() => {
        if (alive) setRecentProjects([]);
      });
    return () => {
      alive = false;
    };
  }, [pathname, projectsRefreshTick]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onMobileClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen, onMobileClose]);

  const toggle = useCallback(() => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(STORE_KEY, next ? '1' : '0');
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  function handleNewProject(closeOnNav?: () => void) {
    closeOnNav?.();
    if (pathname === '/studio') {
      requestNewProject();
      return;
    }
    router.push('/studio?new=1');
  }

  async function signOut() {
    setSigningOut(true);
    clearByokSession();
    try {
      await api.post('/auth/logout');
    } catch {
      /* cookie cleared server-side either way */
    }
    window.location.assign('/login');
  }

  const isOn = (href: string) => {
    if (href === '/studio' && pathname === '/studio') return true;
    return pathname === href || (href !== '/studio' && pathname.startsWith(`${href}/`));
  };

  const initials = getInitials(user?.name, user?.email);

  const renderGroup = (
    group: NavGroup,
    isCompact: boolean,
    closeOnNav?: () => void,
  ) => (
    <div key={group.label}>
      {!isCompact && (
        <p className="mb-1.5 px-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-3">
          {group.label}
        </p>
      )}
      <ul className="space-y-0.5">
        {group.items.map((item) => {
          const Icon = item.icon;
          const active = isOn(item.href);
          const linkNode = (
            <Link
              href={item.href}
              onClick={closeOnNav}
              aria-current={active ? 'page' : undefined}
              aria-label={item.label}
              className={cn(
                'group relative flex min-h-10 items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-sm transition-colors',
                isCompact && 'min-h-11 justify-center px-0',
                active
                  ? 'bg-surface font-medium text-ink shadow-xs'
                  : 'text-ink-2 hover:bg-hover/70 hover:text-ink',
              )}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-2 bottom-2 w-[2.5px] rounded-r-full bg-accent"
                />
              )}
              <Icon
                className={cn(
                  'h-4 w-4 shrink-0',
                  active ? 'text-accent-ink' : 'text-ink-3 group-hover:text-ink',
                )}
                aria-hidden={true}
              />
              {!isCompact && <span className="truncate">{item.label}</span>}
            </Link>
          );

          return (
            <li key={item.href}>
              {isCompact ? (
                <Tooltip>
                  <TooltipTrigger asChild>{linkNode}</TooltipTrigger>
                  <TooltipContent side="right">
                    <span className="font-medium">{item.label}</span>
                    <span className="ml-1.5 opacity-75">{item.hint}</span>
                  </TooltipContent>
                </Tooltip>
              ) : (
                linkNode
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );

  const renderNav = (isCompact: boolean, closeOnNav?: () => void) => (
    <div className="flex h-full flex-col">
      {/* Header aligned strictly to h-14 (56px) to match AppShell TopBar */}
      <div
        className={cn(
          'flex h-14 shrink-0 items-center border-b border-line px-3',
          isCompact ? 'justify-center' : 'justify-between',
        )}
      >
        <Link
          href="/studio"
          onClick={closeOnNav}
          aria-label="Rencang-Rancang studio"
          className={cn(
            'flex items-center gap-2.5 rounded-lg px-1 py-1 text-ink transition-colors hover:text-accent-ink',
            isCompact && 'justify-center',
          )}
        >
          <BrandMark size={26} />
          {!isCompact && (
            <span className="flex flex-col leading-tight">
              <span className="text-[13.5px] font-semibold tracking-tight text-ink">
                Rencang-Rancang
              </span>
              <span className="font-mono text-[10px] text-ink-3">spec studio</span>
            </span>
          )}
        </Link>

        {!isCompact && !closeOnNav && (
          <button
            type="button"
            onClick={toggle}
            aria-expanded={!collapsed}
            aria-controls="studio-rail-nav"
            aria-label={t('Ciutkan bilah samping', 'Collapse sidebar')}
            title={t('Ciutkan bilah samping', 'Collapse sidebar')}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-3 transition-colors hover:bg-hover hover:text-ink"
          >
            <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
          </button>
        )}

        {closeOnNav && (
          <button
            type="button"
            onClick={closeOnNav}
            aria-label={t('Tutup menu navigasi', 'Close navigation menu')}
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-ink-2 hover:bg-hover hover:text-ink"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {isCompact && !closeOnNav && (
        <div className="flex justify-center border-b border-line py-2">
          <button
            type="button"
            onClick={toggle}
            aria-expanded={!collapsed}
            aria-controls="studio-rail-nav"
            aria-label={t('Lebarkan bilah samping', 'Expand sidebar')}
            title={t('Lebarkan bilah samping', 'Expand sidebar')}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-ink-3 transition-colors hover:bg-hover hover:text-ink"
          >
            <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Prominent + New Project action */}
      <div className={cn('shrink-0 px-3 pt-3 pb-1', isCompact && 'flex justify-center px-2')}>
        {isCompact ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={() => handleNewProject(closeOnNav)}
                aria-label={t('Proyek baru', 'New project')}
                className="rr-btn inline-flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-surface text-accent-ink shadow-xs transition-colors hover:border-line-strong hover:bg-canvas"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="right">{t('Proyek baru', 'New project')}</TooltipContent>
          </Tooltip>
        ) : (
          <button
            type="button"
            onClick={() => handleNewProject(closeOnNav)}
            className="rr-btn flex min-h-10 w-full items-center gap-2 rounded-xl border border-line bg-surface px-3.5 text-[13.5px] font-medium text-ink shadow-xs transition-colors hover:border-line-strong hover:bg-canvas"
          >
            <Plus className="h-4 w-4 shrink-0 text-accent-ink" aria-hidden="true" />
            <span>{t('Proyek baru', 'New project')}</span>
          </button>
        )}
      </div>

      <nav
        id={closeOnNav ? 'studio-mobile-nav' : 'studio-rail-nav'}
        aria-label={t('Navigasi utama', 'Primary navigation')}
        className="flex-1 space-y-5 overflow-y-auto px-3 py-4"
      >
        {renderGroup(primaryGroup, isCompact, closeOnNav)}

        {!isCompact && (
          <div>
            <p className="mb-1.5 px-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-3">
              {t('Terbaru', 'Recent')}
            </p>
            {recentProjects === null ? (
              <div className="space-y-1 px-2" aria-hidden="true">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="h-7 rounded-md bg-hover/60 animate-pulse" />
                ))}
              </div>
            ) : recentProjects.length === 0 ? (
              <p className="px-2.5 py-1 text-xs text-ink-3">
                {t('Belum ada proyek', 'No projects yet')}
              </p>
            ) : (
              <ul className="space-y-0.5">
                {recentProjects.map((proj) => {
                  const href = `/projects/${proj.id}`;
                  const active = pathname === href || pathname.startsWith(`${href}/`);
                  return (
                    <li key={proj.id}>
                      <Link
                        href={href}
                        onClick={closeOnNav}
                        aria-current={active ? 'page' : undefined}
                        className={cn(
                          'group relative flex min-h-9 items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[13px] transition-colors',
                          active
                            ? 'bg-surface font-medium text-ink shadow-xs'
                            : 'text-ink-2 hover:bg-hover/70 hover:text-ink',
                        )}
                      >
                        {active && (
                          <span
                            aria-hidden="true"
                            className="absolute left-0 top-2 bottom-2 w-[2.5px] rounded-r-full bg-accent"
                          />
                        )}
                        <span className="flex min-w-0 items-center gap-2">
                          <span
                            aria-hidden="true"
                            className="h-2 w-2 shrink-0 rounded-full"
                            style={{ backgroundColor: proj.accentColor || 'var(--accent)' }}
                          />
                          <span className="truncate">{proj.name}</span>
                        </span>
                        <span className="shrink-0 font-mono text-[10.5px] text-ink-3">
                          {proj.docsReady}/{proj.docsTotal || 6}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}

        {renderGroup(settingsGroup, isCompact, closeOnNav)}
      </nav>

      <footer className="shrink-0 border-t border-line p-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))]">
        {closeOnNav && (
          <div className="mb-2.5 flex items-center justify-between gap-2 rounded-lg border border-line bg-canvas/70 px-2.5 py-2 sm:hidden">
            <LanguageToggle />
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                theme === 'dark'
                  ? t('Beralih ke mode terang', 'Switch to light mode')
                  : t('Beralih ke mode gelap', 'Switch to dark mode')
              }
              className="rr-btn inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-xs font-medium text-ink transition-colors hover:bg-subtle"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="h-3.5 w-3.5 text-ink-2" aria-hidden="true" />
                  <span>{t('Terang', 'Light')}</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 text-ink-2" aria-hidden="true" />
                  <span>{t('Gelap', 'Dark')}</span>
                </>
              )}
            </button>
          </div>
        )}

        {isCompact ? (
          <div className="flex flex-col items-center gap-1.5">
            <Tooltip>
              <TooltipTrigger asChild>
                <Link
                  href="/profile"
                  onClick={closeOnNav}
                  aria-label={t('Profil akun', 'Account profile')}
                  className="flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-surface font-mono text-xs font-semibold text-ink transition-colors hover:border-line-strong"
                >
                  {initials}
                </Link>
              </TooltipTrigger>
              <TooltipContent side="right">
                {user?.name || user?.email || t('Profil', 'Profile')}
              </TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  disabled={signingOut}
                  aria-label={t('Keluar dari akun', 'Sign out')}
                  className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg text-ink-2 transition-colors hover:bg-hover hover:text-ink"
                >
                  <LogOut className="h-4 w-4 text-ink-3" aria-hidden="true" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="right">
                {signingOut ? t('Keluar...', 'Signing out...') : t('Keluar', 'Sign out')}
              </TooltipContent>
            </Tooltip>
          </div>
        ) : (
          <div className="flex items-center gap-1.5">
            <Link
              href="/profile"
              onClick={closeOnNav}
              className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg px-2 py-1.5 transition-colors hover:bg-hover/70"
            >
              <span
                aria-hidden="true"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line bg-surface font-mono text-[11px] font-semibold text-accent-ink"
              >
                {initials}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5">
                  <span className="truncate text-xs font-medium text-ink" title={user?.email}>
                    {user?.name || user?.email || t('Profil', 'Profile')}
                  </span>
                  {user?.role === 'owner' && (
                    <span className="shrink-0 rounded bg-accent-soft px-1.5 py-0.5 font-mono text-[9.5px] font-medium text-accent-ink">
                      admin
                    </span>
                  )}
                </span>
                <span className="mt-0.5 flex items-center justify-between gap-2 font-mono text-[10.5px] text-ink-3">
                  <span className="truncate" title={user?.email}>
                    {user?.email ?? 'local'}
                  </span>
                  <span className="shrink-0">{APP_VERSION}</span>
                </span>
              </span>
            </Link>

            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  disabled={signingOut}
                  aria-label={t('Keluar dari akun', 'Sign out')}
                  className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg text-ink-3 transition-colors hover:bg-hover hover:text-ink"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                </button>
              </TooltipTrigger>
              <TooltipContent>
                {signingOut ? t('Keluar...', 'Signing out...') : t('Keluar', 'Sign out')}
              </TooltipContent>
            </Tooltip>
          </div>
        )}
      </footer>
    </div>
  );

  return (
    <>
      {/* Desktop collapsible sidebar */}
      <aside
        data-collapsed={collapsed ? '1' : '0'}
        className={cn(
          'sticky top-0 hidden h-screen shrink-0 flex-col border-r border-line bg-sidebar transition-[width] duration-150 md:flex',
          collapsed ? 'w-16' : 'w-60',
        )}
      >
        {renderNav(collapsed)}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label={t('Navigasi studio', 'Studio navigation')}
        >
          <div
            className="fixed inset-0 bg-scrim backdrop-blur-[2px]"
            onClick={onMobileClose}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex h-dvh w-72 max-w-[86vw] flex-col border-r border-line bg-sidebar shadow-popover">
            {renderNav(false, onMobileClose)}
          </aside>
        </div>
      )}
    </>
  );
}
