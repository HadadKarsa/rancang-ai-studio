'use client';

import * as React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Check, Code2, Copy, Eye, AlertTriangle } from 'lucide-react';
import { useTheme } from '@/components/ui';
import { useLocale } from '@/lib/i18n/LocaleProvider';
import { cn } from '@/lib/cn';

let mermaidCounter = 0;
let mermaidQueue: Promise<void> = Promise.resolve();

function cleanupMermaidNodes(renderId: string, sandbox: HTMLElement | null) {
  try {
    sandbox?.remove();
  } catch {
    /* ignore */
  }
  if (typeof document !== 'undefined') {
    document.getElementById(`d${renderId}`)?.remove();
    document.getElementById(renderId)?.remove();
  }
}

function MermaidBlock({ code }: { code: string }) {
  const { theme } = useTheme();
  const { t } = useLocale();
  const [svg, setSvg] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [showSource, setShowSource] = React.useState(false);
  const [copied, setCopied] = React.useState(false);
  const idRef = React.useRef(`mmd-${++mermaidCounter}`);

  React.useEffect(() => {
    let alive = true;
    setError(null);
    const renderId = `${idRef.current}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    const run = async () => {
      if (!alive || typeof document === 'undefined') return;
      let sandbox: HTMLDivElement | null = null;
      try {
        const mod = await import('mermaid');
        const mermaid = mod.default;
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: 'strict',
          theme: theme === 'dark' ? 'dark' : 'base',
          themeVariables:
            theme === 'dark'
              ? {
                  background: '#222c3d',
                  primaryColor: '#2a364a',
                  primaryTextColor: '#eef2f8',
                  primaryBorderColor: '#6c7f9c',
                  lineColor: '#99aac2',
                  secondaryColor: '#1c2433',
                  tertiaryColor: '#2a364a',
                  fontFamily: 'Schibsted Grotesk, system-ui, sans-serif',
                }
              : {
                  background: '#ffffff',
                  primaryColor: '#f3f1ec',
                  primaryTextColor: '#1c1917',
                  primaryBorderColor: '#d2ccc0',
                  lineColor: '#57534e',
                  secondaryColor: '#faf9f6',
                  tertiaryColor: '#efece4',
                  fontFamily: 'Schibsted Grotesk, system-ui, sans-serif',
                },
        });
        if (!alive) return;

        await mermaid.parse(code.trim());
        if (!alive) return;

        // Isolated offscreen sandbox so Mermaid v12 never leaves stray SVGs in document.body.
        sandbox = document.createElement('div');
        sandbox.setAttribute('aria-hidden', 'true');
        sandbox.style.cssText =
          'position:fixed;left:-99999px;top:-99999px;width:1200px;height:800px;overflow:hidden;opacity:0;visibility:hidden;pointer-events:none;';
        document.body.appendChild(sandbox);

        const { svg: rendered } = await mermaid.render(renderId, code.trim(), sandbox);
        if (alive) setSvg(rendered);
      } catch (e) {
        if (alive) {
          setSvg(null);
          setError(
            e instanceof Error
              ? e.message
              : t('Sintaks diagram Mermaid tidak valid.', 'Invalid Mermaid diagram syntax.'),
          );
        }
      } finally {
        cleanupMermaidNodes(renderId, sandbox);
      }
    };

    mermaidQueue = mermaidQueue.then(run, run);

    return () => {
      alive = false;
      cleanupMermaidNodes(renderId, null);
    };
  }, [code, theme, t]);

  async function copySource() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="my-5 overflow-hidden rounded-xl border border-line bg-canvas">
      <div className="flex items-center justify-between gap-2 border-b border-line bg-sidebar px-3.5 py-2">
        <span className="font-mono text-xs text-ink-2">{t('Diagram Mermaid', 'Mermaid Diagram')}</span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowSource((v) => !v)}
            className="inline-flex min-h-9 sm:min-h-7 items-center gap-1 rounded-md border border-line bg-surface px-2.5 sm:px-2 py-0.5 text-xs text-ink-2 hover:text-ink"
          >
            {showSource ? (
              <>
                <Eye className="h-3 w-3" aria-hidden="true" />
                <span>Diagram</span>
              </>
            ) : (
              <>
                <Code2 className="h-3 w-3" aria-hidden="true" />
                <span>{t('Kode', 'Code')}</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => void copySource()}
            aria-label={t('Salin kode Mermaid', 'Copy Mermaid code')}
            className="inline-flex min-h-9 sm:min-h-7 items-center gap-1 rounded-md border border-line bg-surface px-2.5 sm:px-2 py-0.5 text-xs text-ink-2 hover:text-ink"
          >
            {copied ? (
              <Check className="h-3 w-3 text-ready-ink" aria-hidden="true" />
            ) : (
              <Copy className="h-3 w-3" aria-hidden="true" />
            )}
            <span>{copied ? t('Disalin', 'Copied') : t('Salin', 'Copy')}</span>
          </button>
        </div>
      </div>

      {showSource ? (
        <pre className="!my-0 !rounded-none !border-0 overflow-x-auto p-4 font-mono text-xs text-ink">
          <code>{code}</code>
        </pre>
      ) : error ? (
        <div className="space-y-3 p-4">
          <div className="flex items-start gap-2 rounded-lg border border-warn/35 bg-warn-soft px-3 py-2 text-xs text-warn">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              {t(
                'Diagram tidak dapat dirender otomatis. Menampilkan kode sumber Mermaid.',
                'Diagram could not be rendered automatically. Showing Mermaid source code.',
              )}
            </span>
          </div>
          <pre className="!my-0 overflow-x-auto rounded-lg border border-line bg-sidebar p-3 font-mono text-xs text-ink">
            <code>{code}</code>
          </pre>
        </div>
      ) : svg ? (
        <div
          className="overflow-x-auto bg-surface p-4 flex justify-center [&_svg]:max-w-full [&_svg]:h-auto"
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      ) : (
        <div className="p-6 text-center font-mono text-xs text-ink-3">
          {t('Merender diagram...', 'Rendering diagram...')}
        </div>
      )}
    </div>
  );
}

function CopyablePre({
  children,
  rawText,
}: {
  children: React.ReactNode;
  rawText: string;
}) {
  const { t } = useLocale();
  const [copied, setCopied] = React.useState(false);
  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(rawText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* ignore */
    }
  }
  return (
    <div className="group relative my-4">
      <button
        type="button"
        onClick={() => void handleCopy()}
        aria-label={t('Salin blok kode', 'Copy code block')}
        className="absolute right-2 top-2 inline-flex min-h-8 items-center gap-1 rounded-md border border-line bg-surface/95 px-2.5 text-[11px] font-medium text-ink-2 opacity-90 transition-opacity hover:opacity-100 hover:text-ink"
      >
        {copied ? (
          <Check className="h-3 w-3 text-ready-ink" aria-hidden="true" />
        ) : (
          <Copy className="h-3 w-3" aria-hidden="true" />
        )}
        <span>{copied ? t('Disalin', 'Copied') : t('Salin', 'Copy')}</span>
      </button>
      <pre className="!my-0 !pt-11 sm:!pt-4">{children}</pre>
    </div>
  );
}

export function MarkdownRenderer({
  content,
  className,
  streaming = false,
}: {
  content: string;
  className?: string;
  streaming?: boolean;
}) {
  const { t } = useLocale();
  return (
    <div className={cn('prose-fresh', className)}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          pre({ children }) {
            const child = React.Children.toArray(children)[0];
            if (React.isValidElement<{ className?: string; children?: React.ReactNode }>(child)) {
              const cls = child.props.className ?? '';
              const raw = String(child.props.children ?? '').replace(/\n$/, '');
              if (cls.includes('language-mermaid')) {
                if (streaming) {
                  return (
                    <div className="my-4 overflow-hidden rounded-xl border border-line bg-canvas">
                      <div className="border-b border-line bg-sidebar px-3.5 py-2 font-mono text-xs text-ink-3">
                        {t(
                          'Diagram Mermaid (dirender setelah dokumen selesai)',
                          'Mermaid Diagram (rendered once document finishes)',
                        )}
                      </div>
                      <pre className="!my-0 !rounded-none !border-0 overflow-x-auto p-4 font-mono text-xs text-ink-2">
                        <code>{raw}</code>
                      </pre>
                    </div>
                  );
                }
                return <MermaidBlock code={raw} />;
              }
              return <CopyablePre rawText={raw}>{children}</CopyablePre>;
            }
            return <pre>{children}</pre>;
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
