import type { DocumentType } from '@/lib/db/enums';
import {
  listCurrentVersionsForProject,
  listDocuments,
  setDocumentStatus,
} from '@/lib/db/repositories/documents';

/**
 * Canonical upstream -> downstream dependency order for specification documents.
 * Every document depends on all core documents before it in this sequence.
 */
export const CANONICAL_CORE_ORDER: readonly DocumentType[] = [
  'prd',
  'architecture',
  'database',
  'api',
  'tasks',
  'memory',
];

const UPSTREAM_LABELS: Record<DocumentType, string> = {
  prd: '01_PRD.md (Product Requirements)',
  architecture: '02_Architecture.md (System Architecture)',
  database: '03_Database.md (Database Schema)',
  api: '04_API_Contracts.md (API Contracts)',
  tasks: '05_Task_Checklist.md (Task Checklist)',
  memory: '06_Project_Memory.md (Project Memory)',
  wireframe: '07_Wireframes.md (Wireframes)',
};

/**
 * Generous upstream context limits (v0.3.1):
 * Previous 12k char slice truncated 40-65% of Database and API contracts.
 * 40k per doc / 140k total preserves full schemas and endpoints cleanly.
 */
export const UPSTREAM_DOC_CHAR_LIMIT = 40_000;
export const UPSTREAM_TOTAL_CHAR_LIMIT = 140_000;

export interface UpstreamDocumentContext {
  type: DocumentType;
  label: string;
  content: string;
}

/** Core document types that must be read before generating `targetType`. */
export function getUpstreamTypes(targetType: DocumentType): DocumentType[] {
  if (targetType === 'wireframe') {
    return [...CANONICAL_CORE_ORDER];
  }
  const idx = CANONICAL_CORE_ORDER.indexOf(targetType);
  if (idx <= 0) return [];
  return CANONICAL_CORE_ORDER.slice(0, idx);
}

/** Core document types that depend on `sourceType` and go stale if `sourceType` changes. */
export function getDownstreamTypes(sourceType: DocumentType): DocumentType[] {
  const idx = CANONICAL_CORE_ORDER.indexOf(sourceType);
  if (idx < 0 || idx >= CANONICAL_CORE_ORDER.length - 1) return [];
  return CANONICAL_CORE_ORDER.slice(idx + 1);
}

/**
 * Loads all already-generated upstream documents for `targetType` straight from DB,
 * in canonical order. Used uniformly by full batch, resume batch ("Continue remaining"),
 * and single-document generation/regeneration so downstream specs never run blind.
 */
export async function loadUpstreamDocuments(
  projectId: string,
  targetType: DocumentType,
): Promise<UpstreamDocumentContext[]> {
  const upstreamTypes = getUpstreamTypes(targetType);
  if (upstreamTypes.length === 0) return [];

  const [docs, versions] = await Promise.all([
    listDocuments(projectId),
    listCurrentVersionsForProject(projectId),
  ]);

  const byType = new Map(docs.map((d) => [d.type, d]));
  const out: UpstreamDocumentContext[] = [];
  let totalChars = 0;

  for (const type of upstreamTypes) {
    const doc = byType.get(type);
    if (!doc) continue;
    // Never feed failed, pending, or currently-generating partial drafts into downstream specs.
    if (doc.status !== 'ready' && doc.status !== 'stale') continue;
    const version = versions.get(type);
    const raw = version?.contentMd?.trim();
    if (!raw) continue;

    const remaining = UPSTREAM_TOTAL_CHAR_LIMIT - totalChars;
    if (remaining <= 0) break;

    const limit = Math.min(UPSTREAM_DOC_CHAR_LIMIT, remaining);
    const content =
      raw.length > limit
        ? `${raw.slice(0, limit)}\n\n[...truncated at ${limit} chars due to context budget]`
        : raw;

    out.push({
      type,
      label: UPSTREAM_LABELS[type],
      content,
    });
    totalChars += content.length;
  }

  return out;
}

/**
 * Whenever an upstream document is generated, regenerated, manually edited, or restored,
 * mark any downstream core documents currently marked `ready` as `stale` so the user
 * knows to resync them (especially 06_Project_Memory.md) before exporting.
 */
export async function markDownstreamStale(
  projectId: string,
  sourceType: DocumentType,
): Promise<DocumentType[]> {
  const downstreamTypes = getDownstreamTypes(sourceType);
  if (downstreamTypes.length === 0) return [];

  const docs = await listDocuments(projectId);
  const marked: DocumentType[] = [];
  for (const doc of docs) {
    if (downstreamTypes.includes(doc.type) && doc.status === 'ready') {
      await setDocumentStatus(doc.id, 'stale');
      marked.push(doc.type);
    }
  }
  return marked;
}
