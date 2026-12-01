'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  BookMarked,
  Code2,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileArchive,
  FileText,
  Layout,
  Search,
  Trash2,
} from 'lucide-react';
import { api, ApiError } from '@/lib/client/api';
import {
  Badge,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  useToast,
} from '@/components/ui';
import { MarkdownRenderer } from '@/components/workspace/MarkdownRenderer';
import { useLocale, type Locale } from '@/lib/i18n/LocaleProvider';
import { cn } from '@/lib/cn';

interface LibraryItem {
  id: string;
  kind: 'document' | 'export' | 'wireframe';
  title: string;
  projectId: string | null;
  projectName: string | null;
  documentId: string | null;
  documentType: string | null;
  createdAt: string;
  bytes: number;
}

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(iso: string, locale: Locale): string {
  return new Date(iso).toLocaleDateString(locale === 'en' ? 'en-US' : 'id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function KindIcon({ kind }: { kind: LibraryItem['kind'] }) {
  if (kind === 'wireframe') return <Layout className="h-4 w-4" aria-hidden="true" />;
  if (kind === 'export') return <FileArchive className="h-4 w-4" aria-hidden="true" />;
  return <FileText className="h-4 w-4" aria-hidden="true" />;
}

export default function LibraryPage() {
  const { toast } = useToast();
  const { locale, t } = useLocale();

  const kindLabel: Record<LibraryItem['kind'], string> = useMemo(
    () => ({
      document: t('Dokumen', 'Document'),
      export: t('Ekspor', 'Export'),
      wireframe: 'Wireframe',
    }),
    [t],
  );

  const [items, setItems] = useState<LibraryItem[]>([]);
  const projectGroups = useMemo(() => {
    const groups = new Map<string | null, LibraryItem[]>();
    for (const item of items) {
      const group = groups.get(item.projectId);
      if (group) group.push(item);
      else groups.set(item.projectId, [item]);
    }
    return Array.from(groups.entries());
  }, [items]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [kind, setKind] = useState<'' | LibraryItem['kind']>('');
  const [q, setQ] = useState('');
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);

  // Master-detail selection & payload preview
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);
  const [payload, setPayload] = useState<string>('');
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [wireframeShowCode, setWireframeShowCode] = useState(false);

  // Delete confirmation
  const [confirmItem, setConfirmItem] = useState<LibraryItem | null>(null);
  const [removing, setRemoving] = useState(false);

  const payloadCache = useRef<Map<string, string>>(new Map());
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const load = useCallback(
    async (type: '' | LibraryItem['kind'], search: string, cursor?: string) => {
      if (!cursor) setState('loading');
      setError(null);
      try {
        const qs = new URLSearchParams();
        if (type) qs.set('type', type);
        if (search.trim()) qs.set('q', search.trim());
        if (cursor) qs.set('cursor', cursor);
        const r = await api.get<{ items: LibraryItem[]; nextCursor: string | null }>(
          `/library?${qs.toString()}`,
        );
        setItems((prev) => (cursor ? [...prev, ...r.items] : r.items));
        setNextCursor(r.nextCursor);
        if (!cursor) {
          setSelectedId((prev) => {
            if (prev && r.items.some((i) => i.id === prev)) return prev;
            return null;
          });
        }
        setState('ready');
      } catch (e) {
        setError(e instanceof ApiError ? e.message : t('Gagal memuat Library', 'Failed to load Library'));
        setState('error');
      }
    },
    [t],
  );

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      void load(kind, q);
    }, 200);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [kind, q, load]);

  const selectedItem = useMemo(
    () => items.find((i) => i.id === selectedId) ?? null,
    [items, selectedId],
  );

  useEffect(() => {
    if (!selectedId) {
      setPayload('');
      return;
    }
    const cached = payloadCache.current.get(selectedId);
    if (cached !== undefined) {
      setPayload(cached);
      setLoadingDetail(false);
      return;
    }
    let alive = true;
    setLoadingDetail(true);
    setWireframeShowCode(false);
    api
      .get<{ item: LibraryItem; payload: string }>(`/library/${selectedId}`)
      .then((res) => {
        if (!alive) return;
        payloadCache.current.set(selectedId, res.payload ?? '');
        setPayload(res.payload ?? '');
      })
      .catch((e) => {
        if (alive) {
          setPayload('');
          toast({
            tone: 'error',
            title: t('Gagal memuat pratinjau artefak', 'Failed to load artifact preview'),
            description: e instanceof ApiError ? e.message : undefined,
          });
        }
      })
      .finally(() => {
        if (alive) setLoadingDetail(false);
      });
    return () => {
      alive = false;
    };
  }, [selectedId, toast, t]);

  async function removeItem(item: LibraryItem) {
    setRemoving(true);
    try {
      await api.delete(`/library/${item.id}`);
      payloadCache.current.delete(item.id);
      setItems((prev) => {
        const next = prev.filter((i) => i.id !== item.id);
        if (selectedId === item.id) {
          setSelectedId(null);
          setMobileDetailOpen(false);
        }
        return next;
      });
      setConfirmItem(null);
      toast({
        tone: 'info',
        title: t(`"${item.title}" dihapus dari Library`, `"${item.title}" removed from Library`),
      });
    } catch (e) {
      toast({
        tone: 'error',
        title: t('Gagal menghapus artefak', 'Failed to remove artifact'),
        description: e instanceof ApiError ? e.message : undefined,
      });
    } finally {
      setRemoving(false);
    }
  }

  async function copyPayload() {
    if (!payload) return;
    try {
      await navigator.clipboard.writeText(payload);
      toast({ tone: 'success', title: t('Isi artefak disalin ke papan klip', 'Artifact copied to clipboard') });
    } catch {
      toast({ tone: 'error', title: t('Gagal menyalin ke papan klip', 'Failed to copy to clipboard') });
    }
  }

  function downloadPayload(item: LibraryItem) {
    if (!payload) return;
    const ext = item.kind === 'wireframe' ? 'html' : item.kind === 'export' ? 'txt' : 'md';
    const slug = item.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'artifact';
    const blob = new Blob([payload], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slug}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-5 sm:px-8 sm:py-7 space-y-5 sm:space-y-6">
      <header className="space-y-1.5 border-t-2 border-accent pt-3">
        <h1 className="text-[clamp(1.6rem,2.5vw,2.15rem)] font-medium leading-tight tracking-[-0.03em] text-ink">
          Library
        </h1>
        <p className="text-sm text-ink-2">
          {t(
            'Buka proyek untuk melihat dokumen dan ekspornya.',
            'Open a project group to inspect saved documents and exports.',
          )}
        </p>
      </header>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-danger/35 bg-danger-soft px-4 py-3 text-sm text-danger-ink"
        >
          {error}
        </div>
      )}

      {state === 'ready' && items.length === 0 && !q && !kind ? (
        <div className="rounded-xl border border-dashed border-line-strong bg-surface/60 px-6 py-12 text-center">
          <BookMarked className="mx-auto h-7 w-7 text-ink-3" aria-hidden="true" />
          <h2 className="mt-3 text-base font-semibold text-ink">{t('Library masih kosong', 'Library is empty')}</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-ink-2">
            {t(
              'Buka dokumen di ruang kerja proyek, lalu pilih "Simpan ke Library" untuk menyimpannya sebagai arsip yang mudah diakses kembali.',
              'Open any document inside a project workspace and choose "Save to Library" to keep reusable snapshots grouped by project.',
            )}
          </p>
          <div className="mt-5">
            <Link
              href="/studio"
              className="rr-btn inline-flex min-h-11 items-center rounded-lg bg-accent px-4 text-sm font-medium text-white hover:bg-accent-hover"
            >
              {t('Buka Studio', 'Open Studio')}
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[340px_1fr] lg:items-start">
          {/* Master List Pane */}
          <section
            aria-label={t('Daftar artefak tersimpan', 'Saved artifacts list')}
            className={cn(
              'rounded-xl border border-line bg-surface overflow-hidden',
              mobileDetailOpen && 'hidden lg:block',
            )}
          >
            <div className="space-y-3 border-b border-line bg-sidebar/50 p-3.5">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder={t('Cari judul artefak...', 'Search artifact title...')}
                  aria-label={t('Cari di Library', 'Search Library')}
                  className="w-full min-h-10 rounded-lg border border-line-strong bg-surface pl-9 pr-3 py-1.5 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none"
                />
              </div>

              <div
                className="flex flex-wrap gap-1.5"
                role="group"
                aria-label={t('Saring jenis artefak', 'Filter artifact kind')}
              >
                {(
                  [
                    ['', t('Semua', 'All')],
                    ['document', t('Dokumen', 'Document')],
                    ['export', t('Ekspor', 'Export')],
                  ] as const
                ).map(([v, label]) => (
                  <button
                    key={v || 'all'}
                    type="button"
                    aria-pressed={kind === v}
                    onClick={() => setKind(v)}
                    className={cn(
                      'min-h-11 sm:min-h-9 rounded-lg border px-3 py-1 text-xs font-medium transition-colors',
                      kind === v
                        ? 'border-ink bg-ink text-canvas'
                        : 'border-line-strong bg-surface text-ink-2 hover:text-ink',
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {state === 'loading' && items.length === 0 ? (
              <div className="p-4 space-y-2.5">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="h-16 rounded-xl bg-subtle animate-pulse" />
                ))}
              </div>
            ) : items.length === 0 ? (
              <p className="p-6 text-center text-sm text-ink-2">
                {t('Tidak ada artefak yang cocok dengan filter ini.', 'No artifacts match this filter.')}
              </p>
            ) : (
              <div className="max-h-[68vh] overflow-y-auto">
                {projectGroups.map(([projectId, entries]) => (
                  <details
                    key={projectId ?? 'unassigned'}
                    name="library-project"
                    onToggle={(event) => {
                      if (event.currentTarget.open && selectedItem?.projectId !== projectId) setSelectedId(null);
                    }}
                  >
                    <summary className="cursor-pointer border-b border-line px-4 py-4 text-sm font-semibold">
                      {entries[0]?.projectName ?? t('Tanpa proyek', 'Unassigned')}{' '}
                      <span className="ml-2 text-xs font-normal text-ink-2">
                        {entries.length} {t('item', entries.length === 1 ? 'item' : 'items')}
                      </span>
                    </summary>
                    <ul className="divide-y divide-line">
                      {entries.map((item) => {
                        const active = item.id === selectedId;
                        return (
                          <li key={item.id}>
                            <button
                              type="button"
                              aria-current={active ? 'true' : undefined}
                              onClick={() => {
                                setSelectedId(item.id);
                                setMobileDetailOpen(true);
                              }}
                              className={cn(
                                'flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors',
                                active ? 'bg-accent-soft/50' : 'hover:bg-subtle/60',
                              )}
                            >
                              <span
                                className={cn(
                                  'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border',
                                  active
                                    ? 'border-accent/30 bg-surface text-accent-ink'
                                    : 'border-line bg-canvas text-ink-3',
                                )}
                              >
                                <KindIcon kind={item.kind} />
                              </span>
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-medium text-ink">{item.title}</p>

                                <div className="mt-1.5 flex items-center gap-2 font-mono text-[11px] text-ink-3">
                                  <span>{kindLabel[item.kind]}</span>
                                  <span>·</span>
                                  <span>{formatBytes(item.bytes)}</span>
                                  <span>·</span>
                                  <span>{formatDate(item.createdAt, locale)}</span>
                                </div>
                              </div>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </details>
                ))}
              </div>
            )}

            {nextCursor && (
              <div className="border-t border-line p-3 text-center">
                <Button size="sm" variant="ghost" onClick={() => void load(kind, q, nextCursor)}>
                  {t('Muat lebih banyak', 'Load more')}
                </Button>
              </div>
            )}
          </section>

          {/* Detail Preview Pane */}
          <section
            aria-label={t('Pratinjau artefak', 'Artifact preview')}
            className={cn(
              'min-w-0 rounded-xl border border-line bg-surface overflow-hidden lg:sticky lg:top-20',
              !mobileDetailOpen && 'hidden lg:block',
            )}
          >
            {!selectedItem ? (
              <div className="p-10 text-center text-sm text-ink-3">
                {t(
                  'Buka proyek, lalu pilih dokumen untuk melihat isinya.',
                  'Open a project group, then select a document to view its contents.',
                )}
              </div>
            ) : (
              <>
                <header className="border-b border-line bg-sidebar/40 px-4 py-3.5 sm:px-5 sm:py-4 space-y-3">
                  <div className="flex items-center justify-between gap-2 lg:hidden">
                    <Button size="sm" variant="ghost" onClick={() => setMobileDetailOpen(false)}>
                      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                      {t('Kembali ke daftar', 'Back to list')}
                    </Button>
                  </div>

                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone="neutral">{kindLabel[selectedItem.kind]}</Badge>
                        {selectedItem.projectName && (
                          <span className="text-xs text-ink-2">{selectedItem.projectName}</span>
                        )}
                      </div>
                      <h2 className="mt-1.5 truncate text-lg font-semibold tracking-tight text-ink">
                        {selectedItem.title}
                      </h2>
                      <p className="mt-0.5 font-mono text-xs text-ink-3">
                        {formatBytes(selectedItem.bytes)} · {t('Disimpan', 'Saved')}{' '}
                        {formatDate(selectedItem.createdAt, locale)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={!payload || loadingDetail}
                        onClick={() => void copyPayload()}
                      >
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        {t('Salin', 'Copy')}
                      </Button>

                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={!payload || loadingDetail}
                        onClick={() => downloadPayload(selectedItem)}
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        {t('Unduh', 'Download')}
                      </Button>

                      {selectedItem.projectId && (
                        <>
                          <a
                            href={`/api/v1/projects/${selectedItem.projectId}/export?format=zip`}
                            download
                            className="rr-btn inline-flex min-h-11 sm:min-h-9 items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3 py-1.5 text-[13px] font-medium text-ink transition-colors hover:bg-subtle"
                          >
                            <FileArchive className="h-3.5 w-3.5" aria-hidden="true" />
                            {t('ZIP Proyek', 'Project ZIP')}
                          </a>
                          <Link
                            href={`/projects/${selectedItem.projectId}`}
                            className="rr-btn inline-flex min-h-11 sm:min-h-9 items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3 py-1.5 text-[13px] font-medium text-ink transition-colors hover:bg-subtle"
                          >
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                            {t('Proyek', 'Project')}
                          </Link>
                        </>
                      )}

                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label={t(`Hapus ${selectedItem.title}`, `Delete ${selectedItem.title}`)}
                        className="text-danger-ink hover:bg-danger-soft"
                        onClick={() => setConfirmItem(selectedItem)}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                </header>

                <div className="p-4 sm:p-6 lg:max-h-[65vh] lg:overflow-y-auto">
                  {loadingDetail ? (
                    <p className="font-mono text-xs text-ink-3">{t('Memuat pratinjau...', 'Loading preview...')}</p>
                  ) : selectedItem.kind === 'wireframe' ? (
                    <div className="space-y-3">
                      <div className="flex justify-end">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => setWireframeShowCode((v) => !v)}
                        >
                          {wireframeShowCode ? (
                            <>
                              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                              {t('Pratinjau HTML', 'HTML Preview')}
                            </>
                          ) : (
                            <>
                              <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                              {t('Lihat kode HTML', 'View HTML code')}
                            </>
                          )}
                        </Button>
                      </div>
                      {wireframeShowCode ? (
                        <pre className="overflow-x-auto rounded-xl border border-line bg-sidebar p-4 font-mono text-xs text-ink">
                          <code>{payload}</code>
                        </pre>
                      ) : (
                        <iframe
                          title={t(`Pratinjau ${selectedItem.title}`, `Preview ${selectedItem.title}`)}
                          sandbox="allow-scripts"
                          srcDoc={payload}
                          width={900}
                          height={480}
                          className="min-h-[420px] w-full rounded-xl border border-line bg-white"
                        />
                      )}
                    </div>
                  ) : (
                    <MarkdownRenderer content={payload} />
                  )}
                </div>
              </>
            )}
          </section>
        </div>
      )}

      {/* Delete confirmation dialog */}
      <Dialog open={Boolean(confirmItem)} onOpenChange={(o) => !o && !removing && setConfirmItem(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {t(
                `Hapus "${confirmItem?.title}" dari Library?`,
                `Remove "${confirmItem?.title}" from Library?`,
              )}
            </DialogTitle>
            <DialogDescription>
              {t(
                'Tindakan ini hanya menghapus salinan yang tersimpan di Library. Proyek, wawancara, dan dokumen aslinya tetap utuh.',
                'This only deletes the saved copy in Library. The original project, interviews, and documents remain intact.',
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" disabled={removing} onClick={() => setConfirmItem(null)}>
              {t('Batal', 'Cancel')}
            </Button>
            <Button
              variant="danger"
              disabled={removing}
              onClick={() => confirmItem && void removeItem(confirmItem)}
            >
              {removing ? t('Menghapus...', 'Removing...') : t('Hapus dari Library', 'Remove from Library')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
