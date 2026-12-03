/**
 * Defensive Mermaid syntax normalizer and auto-repair helper (v0.3.3).
 *
 * Applied in MarkdownRenderer only when strict `mermaid.parse()` rejects
 * an LLM-generated diagram so already-valid diagrams render completely untouched.
 */

const FLOWCHART_SKIP_LINE =
  /^\s*(?:%%|flowchart|graph|subgraph|click|style|classDef|class|linkStyle|accTitle|accDescr|direction|end)\b/i;

function unwrapFence(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/^```[\t ]*mermaid[^\n]*\n([\s\S]*?)\n?```$/i);
  const inner = match?.[1];
  return inner !== undefined ? inner.trim() : trimmed;
}

function repairFlowchartLine(line: string): string {
  if (!line.trim() || FLOWCHART_SKIP_LINE.test(line)) {
    return line;
  }

  let fixed = line;

  // Missing brackets around double-quoted labels: `P0 "Phase 0"` or `E "Label"]` -> `P0["Phase 0"]`
  fixed = fixed.replace(
    /(^|[\s|&>=-])([A-Za-z_][A-Za-z0-9_]*)[ \t]+"([^"\n]+)"\]?/g,
    '$1$2["$3"]',
  );

  // Whitespace between node ID and bracketed label: `A ["Label"]` -> `A["Label"]`
  fixed = fixed.replace(
    /(^|[\s|&>=-])([A-Za-z_][A-Za-z0-9_]*)[ \t]+\["([^"\n]+)"\]/g,
    '$1$2["$3"]',
  );

  // Unquoted rectangular node labels containing quotes or punctuation (`()`, `:`, `/`)
  fixed = fixed.replace(
    /(^|[\s|&>=-])([A-Za-z_][A-Za-z0-9_]*)\[(?![\"(\[/\\])([^\]\n]+)\]/g,
    (full, prefix: string, id: string, inner: string) => {
      if (!inner.includes('"') && !/[():/]/.test(inner)) {
        return full;
      }
      const cleaned = inner.replace(/"/g, "'").trim();
      return `${prefix}${id}["${cleaned}"]`;
    },
  );

  return fixed;
}

function repairSequenceLine(line: string): string {
  const msgMatch = line.match(
    /^(\s*[^:\n]+?(?:-->>|->>|-->|->|--x|-x|--\)|-\))[^:\n]*:\s*)(.+)$/,
  );
  if (msgMatch && msgMatch[1] !== undefined && msgMatch[2] !== undefined) {
    const body = msgMatch[2].replace(/\s*;\s*$/g, '').replace(/\s*;\s*/g, ', ');
    return `${msgMatch[1]}${body}`;
  }

  const noteMatch = line.match(/^(\s*Note\s+[^:\n]+:\s*)(.+)$/i);
  if (noteMatch && noteMatch[1] !== undefined && noteMatch[2] !== undefined) {
    const body = noteMatch[2].replace(/\s*;\s*$/g, '').replace(/\s*;\s*/g, ', ');
    return `${noteMatch[1]}${body}`;
  }

  return line;
}

function repairErDiagram(lines: string[]): string[] {
  let inEntityBlock = false;
  return lines.map((line) => {
    const trimmed = line.trim();
    if (!inEntityBlock) {
      if (/^[A-Za-z_][A-Za-z0-9_-]*\s*\{$/.test(trimmed)) {
        inEntityBlock = true;
      }
      return line;
    }

    if (trimmed === '}') {
      inEntityBlock = false;
      return line;
    }

    return line.replace(
      /^(\s*)([A-Za-z_][A-Za-z0-9_]*)\(\s*\d+(?:\s*,\s*\d+)?\s*\)(\s+.+)$/,
      '$1$2$3',
    );
  });
}

export function repairMermaidSyntax(source: string): string {
  const normalized = unwrapFence(source)
    .replace(/\r\n?/g, '\n')
    .replace(/\u00a0/g, ' ')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'");

  const lines = normalized.split('\n');
  const header =
    lines.find((l) => l.trim().length > 0 && !l.trim().startsWith('%%'))?.trim() ?? '';

  if (/^(?:flowchart|graph)\b/i.test(header)) {
    return lines.map(repairFlowchartLine).join('\n');
  }

  if (/^sequenceDiagram\b/i.test(header)) {
    return lines.map(repairSequenceLine).join('\n');
  }

  if (/^erDiagram\b/i.test(header)) {
    return repairErDiagram(lines).join('\n');
  }

  return normalized;
}
