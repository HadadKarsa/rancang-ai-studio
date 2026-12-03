import type { DocumentType } from '@/lib/documents/types';
import type { DatabaseEngine, ProjectPurpose } from '@/lib/db/enums';

/**
 * Prompt templates (T-303). Each builder returns { system, prompt }.
 * Output contract: strict Markdown; Mermaid fenced blocks where applicable;
 * wireframe = raw HTML with Tailwind CDN.
 */
export interface GenerationInput {
  projectName: string;
  projectDescription: string | null;
  /** Optional (v0.2.3). Null/undefined emits nothing extra — v0.2.2 behaviour. */
  projectPurpose?: ProjectPurpose | null;
  /** Optional target database engine or ORM (v0.3.1). */
  databaseEngine?: DatabaseEngine | null;
  interviewTranscript: { role: 'assistant' | 'user' | 'system'; content: string }[];
  baselineAssumptions: string[];
  injectedAssets: { name: string; content: string }[];
  /** Already-generated upstream specification documents in canonical order (v0.3.1). */
  upstreamDocuments?: { type: DocumentType; label: string; content: string }[];
  /** Regeneration only. */
  currentContent?: string;
  userInstruction?: string;
  /** Optional user-selected output language (v0.2.8). */
  outputLanguage?: 'id' | 'en';
}

function outputLanguageBlock(lang?: 'id' | 'en'): string {
  if (lang === 'en') {
    return '\nOUTPUT LANGUAGE: Write the entire document (section headings, prose, tables, Mermaid node labels, and open questions) in clear, natural professional English.\n';
  }
  if (lang === 'id') {
    return '\nOUTPUT LANGUAGE: Write the entire document (section headings, prose, tables, Mermaid node labels, and open questions) in clear, natural professional Indonesian (Bahasa Indonesia), keeping standard technical terms (API, endpoint, JWT, SQL, HTTP status codes, code identifiers) accurate.\n';
  }
  return '';
}

const HUMANIZE_PREAMBLE = `You write like a senior human product person, not like a template.
Rules:
- Concrete over generic. Name real trade-offs; never pad with filler.
- No "In today's fast-paced world". No restating the question.
- Short paragraphs, tight tables, decisions stated with reasons.
- Use compact sections so the entire document fits the output budget. Avoid repeating prior specs.
- Keep Mermaid diagrams small and syntactically valid for Mermaid v12. Use ASCII node IDs, ALWAYS wrap flowchart node labels in square brackets with double quotes (e.g. A["Step one"] --> B["Step two"], never bare A "Step one"), one statement per line. In sequenceDiagram messages, never use semicolons (;); use commas instead. For erDiagram use simple entity names and plain Mermaid attribute types without SQL constraints or type parameters. Close each diagram fence.
- Output Markdown only. No preamble, no closing summary of what you wrote.`;

function transcriptBlock(
  transcript: GenerationInput['interviewTranscript'],
  hasDescription = false,
): string {
  if (transcript.length === 0) {
    if (hasDescription) {
      return '(no interview transcript: user skipped interview and supplied detailed project description directly. Treat PROJECT and DESCRIPTION as the primary authoritative brief, use BASELINE ASSUMPTIONS only for standard gaps, make pragmatic defaults where specifics are omitted, and list those assumptions and open questions explicitly for user review.)';
    }
    return '(no interview transcript: work from PROJECT, DESCRIPTION if present, and BASELINE ASSUMPTIONS, listing assumptions and open questions explicitly.)';
  }
  const header = '(interview completed or captured below: treat Founder answers as the highest-priority source of truth, refining DESCRIPTION and BASELINE ASSUMPTIONS wherever they add specifics.)';
  const lines = transcript.map((m) => `${m.role === 'user' ? 'Founder' : 'Interviewer'}: ${m.content}`).join('\n');
  return `${header}\n${lines}`;
}

function assetsBlock(assets: GenerationInput['injectedAssets']): string {
  if (assets.length === 0) return '(none)';
  return assets.map((a) => `### ${a.name}\n${a.content}`).join('\n\n');
}

/**
 * What each purpose asks of the writing (v0.2.3). Kept next to the prompt so the
 * emphasis a document gets and the emphasis the interview asks about cannot
 * drift apart.
 */
export const PURPOSE_DIRECTIVE: Record<ProjectPurpose, { label: string; interviewFocus: string; writingEmphasis: string }> = {
  documentation: {
    label: 'Dokumentasi',
    interviewFocus:
      'who will read this document, the problem context, scope and non-goals, and the decisions that need a clear explanation',
    writingEmphasis:
      'Write a self-contained specification that stands on its own. State the rationale behind each decision, make assumptions explicit, and name trade-offs and open questions plainly. The reader may be a lecturer, a PM, or a teammate who was not in the interview.',
  },
  team: {
    label: 'Implementasi tim',
    interviewFocus:
      'technical constraints, the core user and system flows, integrations, failure and error modes, and acceptance criteria',
    writingEmphasis:
      'Prioritize concrete technical contracts: schemas, module boundaries, dependencies between tasks, failure handling, and acceptance criteria that can be tested. Assume the reader is an engineer who will build from this document.',
  },
  ai_agent: {
    label: 'Implementasi dengan AI agent',
    interviewFocus:
      'technical and implementation constraints (as for a team), plus the execution sequence, invariants that must not change, and decisions that still need confirmation before coding',
    writingEmphasis:
      'Maximize unambiguity across documents: use the same entity, endpoint and file names in every document. Give an explicit step-by-step execution order, state locked invariants, and end with an explicit list of open decisions the user must confirm before coding begins.',
  },
};

/** Empty string when no purpose is set, so a legacy project's prompt is unchanged. */
function purposeBlock(purpose: ProjectPurpose | null | undefined): string {
  if (!purpose) return '';
  const directive = PURPOSE_DIRECTIVE[purpose];
  return `\nTARGET PURPOSE: ${directive.label}\n${directive.writingEmphasis}\n`;
}

export const DATABASE_ENGINE_DIRECTIVE: Record<
  DatabaseEngine,
  { label: string; specGuidance: string }
> = {
  postgresql: {
    label: 'PostgreSQL',
    specGuidance:
      'Target PostgreSQL (15+). Use idiomatic PostgreSQL DDL (UUID/BIGINT, TIMESTAMPTZ, JSONB, CHECK/EXCLUDE constraints, partial/GIN indexes, and PostgreSQL SQL migrations). Keep Architecture, Database, API, Tasks, and Memory aligned to PostgreSQL.',
  },
  mysql: {
    label: 'MySQL',
    specGuidance:
      'Target MySQL 8+ (InnoDB, utf8mb4). Use idiomatic MySQL DDL (BIGINT UNSIGNED or CHAR(36) UUID, DATETIME/TIMESTAMP, JSON, composite indexes, foreign keys, and MySQL-compatible SQL migrations). Avoid PostgreSQL-only features like EXCLUDE USING gist or JSONB.',
  },
  sqlite: {
    label: 'SQLite',
    specGuidance:
      'Target SQLite / libSQL. Use idiomatic SQLite DDL (TEXT, INTEGER, REAL, CHECK constraints, PRAGMA foreign_keys = ON, WAL mode considerations, and SQLite-compatible migrations). Avoid PostgreSQL/MySQL-only syntax.',
  },
  prisma: {
    label: 'Prisma ORM',
    specGuidance:
      'Target Prisma ORM. Define the canonical data model in valid `schema.prisma` blocks (models, enums, @id, @unique, @relation, @@index, @@unique) alongside the Mermaid ERD and Prisma Migrate workflow. State the underlying relational provider clearly and keep all other documents aligned to Prisma model/field names.',
  },
};

function databaseEngineBlock(engine: DatabaseEngine | null | undefined): string {
  if (!engine) return '';
  const directive = DATABASE_ENGINE_DIRECTIVE[engine];
  return `\nTARGET DATABASE ENGINE: ${directive.label}\n${directive.specGuidance}\n`;
}

function upstreamDocsBlock(docs: GenerationInput['upstreamDocuments']): string {
  if (!docs || docs.length === 0) return '';
  const body = docs.map((d) => `### ${d.label}\n${d.content}`).join('\n\n---\n\n');
  return `\nLOCKED UPSTREAM SPECIFICATIONS (CANONICAL CONTRACT - DO NOT CONTRADICT):
The documents below are ALREADY LOCKED for this project. You MUST treat them as canonical truth:
- Reuse the EXACT entity names, table/model names, column names, status enums, API routes, error codes, and v1 scope boundaries defined below.
- NEVER rename, drop, invent conflicting alternatives, or contradict decisions established in upstream documents.
- If an upstream document leaves a minor detail undecided, follow the Founder interview and note it under Open Questions rather than contradicting locked specs.

${body}\n`;
}

function contextBlock(input: GenerationInput): string {
  return `PROJECT: ${input.projectName}
${input.projectDescription ? `DESCRIPTION: ${input.projectDescription}` : ''}
${purposeBlock(input.projectPurpose)}${databaseEngineBlock(input.databaseEngine)}
BASELINE ASSUMPTIONS:
${input.baselineAssumptions.length > 0 ? input.baselineAssumptions.map((a) => `- ${a}`).join('\n') : '(none)'}

INTERVIEW TRANSCRIPT:
${transcriptBlock(input.interviewTranscript, Boolean(input.projectDescription?.trim()))}
${upstreamDocsBlock(input.upstreamDocuments)}
INJECTED CONTEXT (user assets):
${assetsBlock(input.injectedAssets)}`;
}

const SYSTEM = `${HUMANIZE_PREAMBLE}\nYou are producing one document of a connected product specification suite. Stay strictly in scope of the document requested and strictly consistent with all locked upstream specification documents.`;

// ── per-document builders ────────────────────────────────────────────────────

function prdPrompt(input: GenerationInput): string {
  return `${contextBlock(input)}

Write the Product Requirements Document. Sections: Problem & audience; Goals and non-goals; Personas; Core user journeys; Feature set (P0/P1/P2); Success metrics; Risks and open questions.`;
}

function architecturePrompt(input: GenerationInput): string {
  return `${contextBlock(input)}

Write the System Architecture document. Sections: Architectural pattern and why; Component diagram (Mermaid flowchart); Data flow for the core loop; Key technical decisions with trade-offs; Scaling path; Failure modes.`;
}

function databasePrompt(input: GenerationInput): string {
  const engineInstruction =
    input.databaseEngine === 'prisma'
      ? 'Use Prisma ORM (`schema.prisma` models, enums, relations, indexes) plus Prisma Migrate workflow.'
      : input.databaseEngine === 'sqlite'
        ? 'Use idiomatic SQLite DDL (TEXT/INTEGER/REAL, CHECK constraints, foreign keys, WAL mode).'
        : input.databaseEngine === 'mysql'
          ? 'Use idiomatic MySQL 8+ DDL (InnoDB, utf8mb4, composite indexes, foreign keys).'
          : input.databaseEngine === 'postgresql'
            ? 'Use idiomatic PostgreSQL DDL (TIMESTAMPTZ, JSONB, CHECK/EXCLUDE constraints, indexes).'
            : 'Use portable SQL (or justify your chosen relational engine cleanly).';

  return `${contextBlock(input)}

Write the Database Schema document. Sections: Engine choice and justification; ERD (Mermaid erDiagram); Table/Model definitions with columns, types, constraints; Indexing strategy; Migration approach. ${engineInstruction} Every table, status enum, and business rule MUST match the locked PRD and Architecture.`;
}

function apiPrompt(input: GenerationInput): string {
  return `${contextBlock(input)}

Write the API Contracts document. Sections: API style and versioning; Authentication; Error envelope with codes; Every endpoint with method, path, request, response, errors; Pagination and rate limiting. Use fenced json code blocks for payloads. Every entity, field name, status enum, and feature MUST strictly match the locked PRD, Architecture, and Database Schema.`;
}

function tasksPrompt(input: GenerationInput): string {
  return `${contextBlock(input)}

Write the Task Checklist document. Phases 0-8, sequential; each phase lists tasks with a one-line acceptance criterion. Mark dependencies between tasks explicitly. No task longer than one agent turn. Reference the EXACT table/model names from 03_Database and EXACT endpoint paths from 04_API_Contracts.`;
}

function memoryPrompt(input: GenerationInput): string {
  return `${contextBlock(input)}

Write the Project Memory document: the context pack a future AI agent (or a new engineer) reads first. Sections: What this product is in two sentences; Decisions made and why (dated); Vocabulary and canonical naming conventions (exact table, enum, and endpoint names from 01_PRD through 05_Task_Checklist); Things that must not change; Known gaps and next steps. Dense, factual, zero contradictions with upstream specs, no prose padding.`;
}

function wireframePrompt(input: GenerationInput): string {
  return `${contextBlock(input)}

Produce wireframe screens as raw HTML. Contract:
- Each screen is wrapped in <screen name="Screen Name"> ... </screen>.
- Inside, a complete self-contained HTML fragment styled with Tailwind utility classes (CDN script tag <script src="https://cdn.tailwindcss.com"></script> at the top of the first screen only).
- 2–5 screens covering the core loop. Desktop-first, clean, Linear-like density.
- No JavaScript beyond the Tailwind CDN. No external images; use colored divs for placeholders.
Output the screens directly, no commentary.`;
}

const REGEN_INSTRUCTION = (input: GenerationInput): string => `
CURRENT DOCUMENT CONTENT:
${input.currentContent ?? '(none — treat as fresh generation)'}

USER INSTRUCTION FOR THIS REVISION:
${input.userInstruction ?? '(none)'}

Rewrite the document applying the instruction. Keep everything else stable. Output the full revised document, not a diff.`;

const BUILDERS: Record<DocumentType, (input: GenerationInput) => string> = {
  prd: prdPrompt,
  architecture: architecturePrompt,
  database: databasePrompt,
  api: apiPrompt,
  tasks: tasksPrompt,
  memory: memoryPrompt,
  wireframe: wireframePrompt,
};

export function buildDocumentPrompt(type: DocumentType, input: GenerationInput): { system: string; prompt: string } {
  const base = BUILDERS[type](input);
  const langSuffix = outputLanguageBlock(input.outputLanguage);
  const withLang = langSuffix ? `${base}\n${langSuffix}` : base;
  const prompt = input.userInstruction !== undefined ? `${withLang}\n${REGEN_INSTRUCTION(input)}` : withLang;
  return { system: SYSTEM, prompt };
}

// ── interview turn ───────────────────────────────────────────────────────────

export function buildInterviewPrompt(input: {
  projectName: string;
  projectDescription?: string | null;
  projectPurpose?: ProjectPurpose | null;
  databaseEngine?: DatabaseEngine | null;
  baselineAssumptions: string[];
  transcript: GenerationInput['interviewTranscript'];
  questionIndex: number;
  maxQuestions: number;
  outputLanguage?: 'id' | 'en';
}): { system: string; prompt: string } {
  const purpose = input.projectPurpose ? PURPOSE_DIRECTIVE[input.projectPurpose] : null;
  const purposeGuidance = purpose
    ? `\nPURPOSE GUIDANCE (${purpose.label}):\nFocus your questions on ${purpose.interviewFocus}.`
    : '';
  const dbGuidance = input.databaseEngine
    ? `\nDATABASE STACK ALREADY CHOSEN: ${DATABASE_ENGINE_DIRECTIVE[input.databaseEngine].label}. Do not ask which database engine to use; align technical follow-ups to this choice.`
    : '';
  const langGuidance =
    input.outputLanguage === 'en'
      ? '\nLANGUAGE: Ask the question and write suggestions in clear, natural English.'
      : input.outputLanguage === 'id'
        ? '\nLANGUAGE: Ask the question and write suggestions in clear, natural Indonesian (Bahasa Indonesia).'
        : '';

  return {
    system: `You run a warm, sharp product interview. One question at a time. Adaptive: aim for ${input.maxQuestions} questions total (never more), wrap up early when you have enough.
You speak like a thoughtful human collaborator, without corporate filler or restating answers verbatim.${purposeGuidance}${dbGuidance}${langGuidance}
Every reply is STRICT JSON, no markdown fence:
{"question": "...", "suggestions": ["...", "..."], "isComplete": false, "reasoning": "one line, why you ask this"}
"suggestions" holds 2-3 short candidate answers the user might tap. If you are asking a question (even the final question), keep "isComplete": false so the user can reply. Set "isComplete": true ONLY when you have no more questions to ask: write a brief closing confirmation in "question" and return "suggestions": [].`,
    prompt: `PROJECT: ${input.projectName}
${input.projectDescription?.trim() ? `DESCRIPTION: ${input.projectDescription.trim()}\n` : ''}
BASELINE ASSUMPTIONS:
${input.baselineAssumptions.map((a) => `- ${a}`).join('\n') || '(none)'}

TRANSCRIPT SO FAR:
${transcriptBlock(input.transcript)}

This is question ${input.questionIndex} of at most ${input.maxQuestions}. Reply with the JSON object only.`,
  };
}

export interface InterviewTurn {
  question: string;
  suggestions: string[];
  isComplete: boolean;
  reasoning: string;
}

export function parseInterviewTurn(raw: string): InterviewTurn {
  const cleaned = raw.trim().replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    // Model broke the JSON contract — degrade to treating the whole output as the question.
    return { question: raw.trim(), suggestions: [], isComplete: false, reasoning: 'unparseable turn' };
  }
  const obj = (parsed ?? {}) as Record<string, unknown>;
  return {
    question: typeof obj.question === 'string' && obj.question.length > 0 ? obj.question : raw.trim(),
    suggestions: Array.isArray(obj.suggestions) ? obj.suggestions.filter((s): s is string => typeof s === 'string').slice(0, 3) : [],
    isComplete: obj.isComplete === true,
    reasoning: typeof obj.reasoning === 'string' ? obj.reasoning : '',
  };
}
