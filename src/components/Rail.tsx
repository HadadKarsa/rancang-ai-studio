'use client';

import { APP_VERSION } from '@/lib/version';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import {
  FolderKanban,
  BookMarked,
  SlidersHorizontal,
  BookOpen,
  UserRound,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
  X,
  Sun,
  Moon,
} from 'lucide-react';
import { api } from '@/lib/client/api';
import { clearByokSession } from '@/lib/client/byokSession';
import { useLocale } from '@/lib/i18n/LocaleProvider';
import { BrandMark } from '@/components/BrandMark';
import { LanguageToggle } from '@/components/LanguageToggle';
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

export function Rail({ mobileOpen = false, onMobileClose, user }: RailProps) {
  const pathname = usePathname();
  const { t } = useLocale();
  const { theme, toggleTheme } = useTheme();
  const [signingOut, setSigningOut] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const navGroups: NavGroup[] = [
    {
      label: t('Ruang kerja', 'Workspace'),
      items: [
        { href: '/studio', label: 'Studio', hint: t('Proyek dan wawancara', 'Projects and interviews'), icon: FolderKanban },
        { href: '/library', label: 'Library', hint: t('Artefak yang disimpan', 'Saved artifacts'), icon: BookMarked },
      ],
    },
    {
      label: t('Konfigurasi', 'Settings'),
      items: [
        { href: '/models', label: 'Models', hint: t('Model dan kredensial', 'Models and credentials'), icon: SlidersHorizontal },
        { href: '/profile', label: t('Profil', 'Profile'), hint: t('Nama, email, dan kata sandi', 'Name, email, and password'), icon: UserRound },
        { href: '/docs', label: t('Dokumentasi', 'Documentation'), hint: t('Panduan memakai Rencang-Rancang', 'How to use Rencang-Rancang'), icon: BookOpen },
      ],
    },
  ];

  useEffect(() => {
    try {
      setCollapsed(window.localStorage.getItem(STORE_KEY) === '1');
    } catch {
      /* ignore private mode */
    }
  }, []);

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
    if (href === '/studio' && pathname.startsWith('/projects/')) return true;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const renderNav = (isCompact: boolean, closeOnNav?: () => void) => (
    <div className="flex h-full flex-col">
      <div
        className={cn(
          'flex h-13 shrink-0 items-center border-b border-line px-3',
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
          <BrandMark size={28} />
          {!isCompact && (
            <span className="flex flex-col leading-tight">
              <span className="text-[13.5px] font-semibold tracking-tight text-ink">Rencang-Rancang</span>
              <span className="font-mono text-[10.5px] text-ink-3">spec studio</span>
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

      <nav
        id={closeOnNav ? 'studio-mobile-nav' : 'studio-rail-nav'}
        aria-label={t('Navigasi utama', 'Primary navigation')}
        className="flex-1 overflow-y-auto px-3 py-5 space-y-6"
      >
        {navGroups.map((group) => (
          <div key={group.label}>
            {!isCompact && (
              <p className="mb-2 px-2.5 text-[11.5px] font-medium text-ink-3">{group.label}</p>
            )}
            <ul className="space-y-1">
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
                      'group relative flex min-h-11 items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors',
                      isCompact && 'justify-center px-0',
                      active
                        ? 'bg-surface font-medium text-ink'
                        : 'text-ink-2 hover:bg-hover/70 hover:text-ink',
                    )}
                  >
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute left-0 top-2.5 bottom-2.5 w-[2.5px] rounded-r-full bg-accent"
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
        ))}
      </nav>

      <footer className="shrink-0 border-t border-line p-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))]">
        {closeOnNav && (
          <div className="mb-2.5 flex items-center justify-between gap-2 rounded-lg border border-line/70 bg-canvas/70 px-2.5 py-2 sm:hidden">
            <LanguageToggle />
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                theme === 'dark'
                  ? t('Beralih ke mode terang', 'Switch to light mode')
                  : t('Beralih ke mode gelap', 'Switch to dark mode')
              }
              className="rr-btn inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3 text-xs font-medium text-ink transition-colors hover:bg-subtle"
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
        {!isCompact && (
          <Link
            href="/profile"
            onClick={closeOnNav}
            className="mb-1.5 block rounded-lg px-2.5 py-1.5 transition-colors hover:bg-hover/70"
          >
            {user && (
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-xs font-medium text-ink" title={user.email}>
                  {user.name || user.email}
                </span>
                {user.role === 'owner' && (
                  <span className="shrink-0 rounded bg-accent-soft px-1.5 py-0.5 font-mono text-[10px] font-medium text-accent-ink">
                    admin
                  </span>
                )}
              </div>
            )}
            <div className="mt-0.5 flex items-center justify-between gap-2 text-[11px] font-mono text-ink-3">
              <span className="truncate" title={user?.email}>
                {user?.email ?? 'local'}
              </span>
              <span className="shrink-0">{APP_VERSION}</span>
            </div>
          </Link>
        )}
        <button
          type="button"
          onClick={() => void signOut()}
          disabled={signingOut}
          aria-label={t('Keluar dari akun', 'Sign out')}
          title={isCompact ? t('Keluar', 'Sign out') : undefined}
          className={cn(
            'flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-ink-2 transition-colors hover:bg-hover hover:text-ink',
            isCompact && 'justify-center px-0',
          )}
        >
          <LogOut className="h-4 w-4 shrink-0 text-ink-3" aria-hidden="true" />
          {!isCompact && <span>{signingOut ? t('Keluar...', 'Signing out...') : t('Keluar', 'Sign out')}</span>}
        </button>
      </footer>
    </div>
  );

  return (
    <>
      {/* Desktop collapsible sidebar */}
      <aside
        data-collapsed={collapsed ? '1' : '0'}
        className={cn(
          'hidden md:flex shrink-0 flex-col border-r border-line bg-sidebar transition-[width] duration-150 sticky top-0 h-screen',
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
