'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Plus,
  RotateCcw,
  Send,
  CheckCircle2,
  AlertCircle,
  ClipboardList,
  FastForward,
} from 'lucide-react';
import { api, ApiError } from '@/lib/client/api';
import { getRuntimeModelHeaders } from '@/lib/client/byokSession';
import { useLocale, type Locale } from '@/lib/i18n/LocaleProvider';
import { Badge, Button, useToast } from '@/components/ui';
import type { WorkspaceProject } from './types';

interface Session {
  id: string;
  projectId: string;
  status: 'active' | 'completed' | 'abandoned';
  currentStep: number;
  totalSteps: number;
  summary?: string | null;
  createdAt: string;
}

interface Message {
  id: string;
  sessionId: string;
  role: 'assistant' | 'user' | 'system';
  content: string;
  questionIndex: number | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

interface Turn {
  question: string;
  suggestions: string[];
  isComplete: boolean;
  reasoning: string;
}

interface InterviewResp {
  sessions: Session[];
  active: Session | null;
  latest: Session | null;
  messages: Message[];
}

interface AnswerResp {
  questionIndex: number;
  isComplete: boolean;
  nextTurn: Turn | null;
}

function timeOf(iso: string, locale: Locale): string {
  return new Date(iso).toLocaleTimeString(locale === 'en' ? 'en-US' : 'id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function summarizeTopic(question: string | null, index: number, locale: Locale): string {
  if (!question) {
    if (locale === 'en') return index === 0 ? 'Core idea overview' : `Point #${index + 1}`;
    return index === 0 ? 'Gambaran ide utama' : `Poin #${index + 1}`;
  }
  const cleaned = question.replace(/[?!.]+$/, '').trim();
  return cleaned.length > 56 ? `${cleaned.slice(0, 56)}...` : cleaned;
}

interface InterviewPanelProps {
  project: WorkspaceProject;
  initialPrompt?: string | null;
  onPromptConsumed?: () => void;
  onStartWriting: () => void;
}

export function InterviewPanel({
  project,
  initialPrompt,
  onPromptConsumed,
  onStartWriting,
}: InterviewPanelProps) {
  const { toast } = useToast();
  const { locale, t } = useLocale();
  const coreLabels = useMemo(
    () => [
      'PRD',
      t('Arsitektur', 'Architecture'),
      'Database',
      'API',
      t('Tugas', 'Tasks'),
      t('Memori', 'Memory'),
    ],
    [t],
  );
  const [session, setSession] = useState<Session | null>(null);
  const [completed, setCompleted] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [starting, setStarting] = useState(false);
  const [finishingEarly, setFinishingEarly] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);
  const seedDispatchedRef = useRef(false);
  const initialPromptRef = useRef(initialPrompt);
  initialPromptRef.current = initialPrompt;

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const iv = await api.get<InterviewResp>(`/projects/${project.id}/interview`);
      const loaded = iv.messages ?? [];
      setSession(iv.active ?? iv.latest ?? null);
      const isDone = !iv.active && iv.latest?.status === 'completed';
      setCompleted(isDone);
      setMessages(loaded);
      const prompt = initialPromptRef.current;
      if (loaded.length === 0 && !isDone && !prompt && project.description) {
        setDraft((current) => (current.trim().length === 0 ? project.description! : current));
      }
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t('Gagal memuat sesi wawancara', 'Failed to load interview session'));
    } finally {
      setLoading(false);
    }
  }, [project.id, project.description, t]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, pending, completed]);

  const send = useCallback(
    async (raw: string) => {
      const content = raw.trim();
      if (!content || pending) return;
      setDraft('');
      setError(null);
      let s = session;
      const now = new Date().toISOString();
      const optimistic: Message = {
        id: `local-${now}`,
        sessionId: s?.id ?? 'local',
        role: 'user',
        content,
        questionIndex: null,
        metadata: null,
        createdAt: now,
      };
      setMessages((m) => [...m, optimistic]);
      setPending(true);
      try {
        if (!s) {
          const created = await api.post<{ session: Session }>(
            `/projects/${project.id}/interview`,
            {},
          );
          s = created.session;
          setSession(s);
        }
        const res = await api.put<AnswerResp>(
          `/projects/${project.id}/interview`,
          {
            content,
            next: true,
          },
          getRuntimeModelHeaders(),
        );
        if (res.nextTurn) {
          const at = new Date().toISOString();
          setMessages((m) => [
            ...m,
            {
              id: `local-a-${at}`,
              sessionId: s!.id,
              role: 'assistant',
              content: res.nextTurn!.question,
              questionIndex: res.questionIndex,
              metadata: res.nextTurn!.suggestions.length
                ? { suggestions: res.nextTurn!.suggestions }
                : null,
              createdAt: at,
            },
          ]);
        }
        if (res.isComplete || res.nextTurn?.isComplete) {
          setCompleted(true);
          setSession((prev) => (prev ? { ...prev, status: 'completed' } : prev));
          toast({
            tone: 'success',
            title: t('Wawancara selesai', 'Interview complete'),
            description: t('Enam dokumen spesifikasi siap ditulis.', 'All six specification documents are ready to generate.'),
          });
        }
      } catch (e) {
        setMessages((m) => m.filter((x) => x.id !== optimistic.id));
        setDraft(content);
        setError(e instanceof ApiError ? e.message : t('Jawaban gagal terkirim. Coba lagi.', 'Failed to send reply. Please try again.'));
      } finally {
        setPending(false);
      }
    },
    [pending, session, project.id, toast, t],
  );

  useEffect(() => {
    if (
      !loading &&
      initialPrompt &&
      !seedDispatchedRef.current &&
      messages.length === 0 &&
      !completed
    ) {
      seedDispatchedRef.current = true;
      onPromptConsumed?.();
      void send(initialPrompt);
    }
  }, [loading, initialPrompt, messages.length, completed, onPromptConsumed, send]);

  async function restart() {
    setStarting(true);
    setError(null);
    try {
      const { session: s } = await api.post<{ session: Session }>(
        `/projects/${project.id}/interview`,
        { restart: true },
      );
      setSession(s);
      setMessages([]);
      setCompleted(false);
      setDraft('');
      toast({ tone: 'info', title: t('Sesi wawancara dimulai ulang', 'Interview session restarted') });
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t('Gagal memulai ulang wawancara', 'Failed to restart interview'));
    } finally {
      setStarting(false);
    }
  }

  const capturedContext = useMemo(() => {
    const entries: { id: string; topic: string; answer: string }[] = [];
    let lastQuestion: string | null = null;
    for (const msg of messages) {
      if (msg.role === 'assistant') {
        lastQuestion = msg.content;
      } else if (msg.role === 'user') {
        entries.push({
          id: msg.id,
          topic: summarizeTopic(lastQuestion, entries.length, locale),
          answer: msg.content,
        });
      }
    }
    return entries;
  }, [messages, locale]);

  async function finishEarlyAndWrite() {
    setFinishingEarly(true);
    setError(null);
    try {
      const summaryText = capturedContext
        .map((c, i) => `${i + 1}. ${c.topic}: ${c.answer}`)
        .join('\n')
        .slice(0, 3900);
      await api.patch(`/projects/${project.id}/interview`, {
        action: 'complete',
        summary: summaryText || project.description || undefined,
      });
      setCompleted(true);
      toast({
        tone: 'success',
        title: t('Konteks dikunci, mulai menulis spesifikasi', 'Context locked, starting specification generation'),
      });
      onStartWriting();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t('Gagal menyelesaikan wawancara.', 'Failed to complete interview.'));
    } finally {
      setFinishingEarly(false);
    }
  }

  const answers = capturedContext.length;
  const total = session?.totalSteps ?? 8;
  const step = Math.min(answers + (completed ? 0 : 1), total);
  const lastAssistant = [...messages].reverse().find((m) => m.role === 'assistant');
  const suggestions =
    pending || completed
      ? []
      : ((lastAssistant?.metadata?.suggestions as string[] | undefined) ?? []);
  const canSkipToWrite = !completed && !pending && (answers > 0 || Boolean(project.description));

  if (loading) {
    return (
      <div role="status" aria-live="polite" className="rounded-xl border border-line bg-surface p-6 space-y-3">
        <span className="sr-only">{t('Memuat wawancara...', 'Loading interview...')}</span>
        <div className="h-5 w-44 animate-pulse rounded-md bg-subtle" />
        <div className="h-4 w-full animate-pulse rounded-md bg-subtle" />
        <div className="h-4 w-3/4 animate-pulse rounded-md bg-subtle" />
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:gap-6 lg:grid-cols-[1fr_320px] lg:items-start">
      {/* Main conversation column */}
      <div className="flex min-w-0 flex-col rounded-xl border border-line bg-surface overflow-hidden">
        {/* Compact mobile progress + shortcut strip (desktop shows full right sidebar) */}
        <div className="flex items-center justify-between gap-2 border-b border-line bg-sidebar/55 px-4 py-2.5 lg:hidden">
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-medium text-ink-2">
              {t('Langkah', 'Step')}
            </span>
            <span className="font-mono text-xs font-semibold text-ink">
              {completed ? total : step}/{total}
            </span>
          </div>
          {canSkipToWrite && (
            <button
              type="button"
              disabled={finishingEarly}
              onClick={() => void finishEarlyAndWrite()}
              className="rr-btn inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-accent px-3 text-xs font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-50"
            >
              <FastForward className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {finishingEarly ? t('Menyiapkan...', 'Preparing...') : t('Lanjut tulis spek', 'Generate specs')}
              </span>
            </button>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 border-b border-danger/30 bg-danger-soft px-4 py-3 text-sm text-danger-ink sm:px-5"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-4 p-4 sm:space-y-5 sm:p-6" aria-live="polite">
          {messages.length === 0 && !completed && (
            <div className="rounded-xl border border-line bg-canvas p-4 sm:p-5 space-y-2">
              <p className="font-mono text-xs text-ink-3">Rencang-Rancang</p>
              <h2 className="text-lg font-semibold text-ink">
                {t('Ceritakan idemu dulu.', 'Tell us your idea first.')}
              </h2>
              <p className="text-sm leading-relaxed text-ink-2">
                {t(
                  'Tulis satu paragraf singkat: aplikasi apa yang ingin dibuat, siapa penggunanya, dan masalah utama yang diselesaikan. Setelah itu Rencang-Rancang akan mengajukan pertanyaan lanjutan yang terarah.',
                  'Write a short paragraph covering what you want to build, who will use it, and the main problem it solves. Rencang-Rancang will then ask focused follow-up questions.',
                )}
              </p>
            </div>
          )}

          {messages.map((m) =>
            m.role === 'user' ? (
              <div
                key={m.id}
                className="ml-auto max-w-[92%] sm:max-w-2xl rounded-xl border border-line bg-sidebar px-3.5 py-2.5 sm:px-4 sm:py-3"
              >
                <p className="font-mono text-[11px] text-ink-3">
                  {t('Kamu', 'You')} · {timeOf(m.createdAt, locale)}
                </p>
                <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-ink">
                  {m.content}
                </p>
              </div>
            ) : (
              <div key={m.id} className="max-w-2xl space-y-1">
                <p className="font-mono text-[11px] text-accent-ink">Rencang-Rancang</p>
                <p className="text-[15px] font-medium leading-relaxed text-ink">{m.content}</p>
              </div>
            ),
          )}

          {pending && (
            <div className="max-w-2xl space-y-1">
              <p className="font-mono text-[11px] text-accent-ink">Rencang-Rancang</p>
              <p className="inline-flex items-center gap-2 text-sm text-ink-2">
                <span className="wet-caret" aria-hidden="true" />
                <span>{t('Menyusun pertanyaan berikutnya...', 'Drafting next question...')}</span>
              </p>
            </div>
          )}

          {!pending && !completed && suggestions.length > 0 && (
            <div className="space-y-2 pt-1">
              <p className="text-xs font-medium text-ink-3">{t('Saran jawaban cepat', 'Quick reply suggestions')}</p>
              <div className="flex flex-wrap gap-2">
                {suggestions.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => void send(s)}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-line-strong bg-canvas px-3 py-2 text-left text-xs text-ink transition-colors hover:border-accent hover:bg-accent-soft/50 sm:min-h-9 sm:py-1.5"
                  >
                    <Plus className="h-3.5 w-3.5 shrink-0 text-accent-ink" aria-hidden="true" />
                    <span>{s}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {completed && (
            <section className="rounded-xl border border-ready/30 bg-ready-soft/50 p-5 space-y-4">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-ready-ink" aria-hidden="true" />
                <Badge tone="ready">
                  {t(`Wawancara selesai · ${answers} jawaban`, `Interview complete · ${answers} answers`)}
                </Badge>
              </div>
              <div>
                <h2 className="text-lg font-semibold text-ink">
                  {t('Enam dokumen inti siap ditulis.', 'All six core documents are ready to write.')}
                </h2>
                <p className="mt-1 text-sm text-ink-2">
                  {t(
                    'Konteks dari percakapan sudah tersimpan. Lanjutkan ke tab Dokumen untuk membuat keenam dokumen secara berurutan.',
                    'Context from this conversation is saved. Continue to the Documents tab to generate all six documents in dependency order.',
                  )}
                </p>
              </div>
              <ul className="flex flex-wrap gap-2">
                {coreLabels.map((d) => (
                  <li
                    key={d}
                    className="rounded-md border border-line bg-surface px-2.5 py-1 text-xs font-medium text-ink"
                  >
                    {d}
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <Button variant="primary" onClick={onStartWriting}>
                  <span>{t('Tulis dokumen spesifikasi', 'Generate specification documents')}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
                <Button variant="secondary" onClick={() => void restart()} disabled={starting}>
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  {starting ? t('Mengulang...', 'Restarting...') : t('Ulangi wawancara', 'Restart interview')}
                </Button>
              </div>
            </section>
          )}

          <div ref={endRef} />
        </div>

        {!completed && (
          <form
            className="border-t border-line bg-sidebar/50 p-4 sm:p-5 space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              void send(draft);
            }}
          >
            <label htmlFor="interview-answer" className="block text-xs font-medium text-ink-2">
              {t('Jawabanmu', 'Your reply')}
            </label>
            <textarea
              id="interview-answer"
              rows={3}
              value={draft}
              disabled={pending}
              placeholder={
                messages.length === 0
                  ? t(
                      'Contoh: Aplikasi kasir dan pencatatan stok untuk bengkel motor dengan dua kasir...',
                      'e.g. POS and inventory tracking app for a motorcycle workshop with two cashiers...',
                    )
                  : t('Tulis jawabanmu di sini...', 'Write your reply here...')
              }
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void send(draft);
                }
              }}
              className="w-full rounded-xl border border-line-strong bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none"
            />
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
              <span className="hidden sm:inline font-mono text-[11px] text-ink-3">
                {t('Enter kirim · Shift+Enter baris baru', 'Enter to send · Shift+Enter for new line')}
              </span>
              <div className="flex flex-wrap items-center justify-end gap-2">
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  className="min-h-11 w-full justify-center sm:min-h-9 sm:w-auto"
                  disabled={pending || !draft.trim()}
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{pending ? t('Mengirim...', 'Sending...') : t('Kirim jawaban', 'Send reply')}</span>
                </Button>
              </div>
            </div>
          </form>
        )}
      </div>

      {/* Live Context Summary Panel + Progress & Shortcut */}
      <aside className="rounded-xl border border-line bg-surface p-5 space-y-5 lg:sticky lg:top-20">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-ink-2">{t('Kemajuan wawancara', 'Interview progress')}</span>
            <span className="font-mono text-sm font-semibold text-ink">
              {completed ? total : step}/{total}
            </span>
          </div>

          <div
            className="grid gap-1"
            style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}
            role="progressbar"
            aria-label={t('Kemajuan wawancara', 'Interview progress')}
            aria-valuenow={completed ? total : step}
            aria-valuemin={0}
            aria-valuemax={total}
          >
            {Array.from({ length: total }, (_, i) => {
              const n = i + 1;
              const isDone = completed || n < step;
              const isCurrent = !completed && n === step;
              return (
                <span
                  key={n}
                  className={`h-2 rounded-full ${
                    isDone ? 'bg-ready' : isCurrent ? 'bg-accent' : 'bg-subtle'
                  }`}
                />
              );
            })}
          </div>
        </div>

        {/* Live Context Summary */}
        <div className="border-t border-line pt-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink">
              <ClipboardList className="h-3.5 w-3.5 text-ink-3" aria-hidden="true" />
              {t('Ringkasan konteks terkumpul', 'Captured context summary')}
            </h3>
            <span className="font-mono text-[11px] text-ink-3">
              {t(`${answers} poin`, `${answers} pts`)}
            </span>
          </div>

          {project.description && (
            <div className="rounded-lg border border-line bg-canvas p-3">
              <p className="text-[11px] font-medium text-ink-3">{t('Deskripsi awal', 'Initial brief')}</p>
              <p className="mt-1 text-xs leading-relaxed text-ink">{project.description}</p>
            </div>
          )}

          {capturedContext.length === 0 ? (
            <p className="text-xs leading-relaxed text-ink-3">
              {t(
                'Setiap jawaban yang kamu kirim akan dirangkum otomatis di sini agar kamu bisa melihat konteks yang ditangkap AI sebelum menulis dokumen.',
                'Each reply you send is summarized here so you can verify what the AI captured before generating documents.',
              )}
            </p>
          ) : (
            <ol className="max-h-72 space-y-2 overflow-y-auto pr-1">
              {capturedContext.map((entry, idx) => (
                <li
                  key={entry.id}
                  className="rounded-lg border border-line bg-canvas p-2.5 text-xs"
                >
                  <p className="font-medium text-ink-2">
                    <span className="mr-1 font-mono text-[11px] text-ink-3">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    {entry.topic}
                  </p>
                  <p className="mt-1 line-clamp-3 leading-relaxed text-ink">{entry.answer}</p>
                </li>
              ))}
            </ol>
          )}
        </div>

        {/* Enough-already shortcut & Restart */}
        <div className="border-t border-line pt-4 space-y-2">
          {canSkipToWrite && (
            <Button
              variant="primary"
              size="sm"
              className="w-full"
              disabled={finishingEarly}
              onClick={() => void finishEarlyAndWrite()}
            >
              <FastForward className="h-3.5 w-3.5" aria-hidden="true" />
              {finishingEarly
                ? t('Menyiapkan...', 'Preparing...')
                : t('Cukup, lanjut tulis spesifikasi', 'Enough, generate specs now')}
            </Button>
          )}
          {!completed && session && (
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-start text-ink-2"
              onClick={() => void restart()}
              disabled={starting || pending}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              {starting ? t('Memulai ulang...', 'Restarting...') : t('Mulai ulang wawancara', 'Restart interview')}
            </Button>
          )}
        </div>
      </aside>
    </div>
  );
}
