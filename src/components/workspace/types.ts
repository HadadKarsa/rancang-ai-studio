import type { DatabaseEngine, ProjectPurpose } from '@/lib/db/enums';
import type { Locale } from '@/lib/i18n/LocaleProvider';

export type { DatabaseEngine, ProjectPurpose };
export { PROJECT_PURPOSE_LABEL } from '@/lib/export/agentInstructions';

export const DATABASE_ENGINE_LABEL: Record<DatabaseEngine, string> = {
  postgresql: 'PostgreSQL',
  mysql: 'MySQL',
  sqlite: 'SQLite',
  prisma: 'Prisma',
};

export type DocumentType =
  | 'prd'
  | 'architecture'
  | 'database'
  | 'api'
  | 'tasks'
  | 'memory'
  | 'wireframe';

export type DocStatus = 'pending' | 'generating' | 'ready' | 'failed' | 'stale';

export type WorkspaceMode = 'interview' | 'documents';

export interface WorkspaceProject {
  id: string;
  name: string;
  slug: string;
  status: string;
  accentColor: string;
  description: string | null;
  templateId?: string | null;
  purpose: ProjectPurpose | null;
  databaseEngine?: DatabaseEngine | null;
  updatedAt: string;
}

export interface WorkspaceDoc {
  id: string;
  type: DocumentType;
  title: string;
  status: DocStatus;
  orderIndex: number;
  isLocked?: boolean;
  lastGeneratedAt: string | null;
  currentVersionId: string | null;
}

export const CORE_DOC_ORDER: DocumentType[] = [
  'prd',
  'architecture',
  'database',
  'api',
  'tasks',
  'memory',
];

export const DOC_LABEL: Record<DocumentType, string> = {
  prd: 'PRD',
  architecture: 'Arsitektur',
  database: 'Database',
  api: 'API',
  tasks: 'Tugas',
  memory: 'Memori',
  wireframe: 'Wireframe',
};

export const DOC_LABEL_EN: Record<DocumentType, string> = {
  prd: 'PRD',
  architecture: 'Architecture',
  database: 'Database',
  api: 'API',
  tasks: 'Tasks',
  memory: 'Memory',
  wireframe: 'Wireframe',
};

export const DOC_SUBTITLE: Record<DocumentType, string> = {
  prd: 'Visi, pengguna, dan lingkup',
  architecture: 'Komponen dan diagram alur',
  database: 'Tabel, relasi, dan ERD',
  api: 'Endpoint, payload, autentikasi',
  tasks: 'Peta jalan pengerjaan',
  memory: 'Konteks untuk agen AI',
  wireframe: 'Layar HTML interaktif',
};

export const DOC_SUBTITLE_EN: Record<DocumentType, string> = {
  prd: 'Vision, users, and scope',
  architecture: 'Modules and flow diagrams',
  database: 'Tables, relations, and ERD',
  api: 'Endpoints, payloads, and auth',
  tasks: 'Implementation roadmap',
  memory: 'Context for AI agents',
  wireframe: 'Interactive HTML screens',
};

export const DOC_STATUS_LABEL: Record<DocStatus, string> = {
  pending: 'Belum dibuat',
  generating: 'Sedang ditulis',
  ready: 'Siap',
  failed: 'Gagal',
  stale: 'Perlu diperbarui',
};

export const PROJECT_PURPOSE_LABEL_EN: Record<ProjectPurpose, string> = {
  documentation: 'Documentation',
  team: 'Solo or team implementation',
  ai_agent: 'AI agent implementation',
};

export function getDocLabel(type: DocumentType, locale: Locale): string {
  return locale === 'en' ? DOC_LABEL_EN[type] : DOC_LABEL[type];
}

export function getDocSubtitle(type: DocumentType, locale: Locale): string {
  return locale === 'en' ? DOC_SUBTITLE_EN[type] : DOC_SUBTITLE[type];
}

export function getPurposeLabel(purpose: ProjectPurpose, locale: Locale): string {
  if (locale === 'en') return PROJECT_PURPOSE_LABEL_EN[purpose];
  if (purpose === 'documentation') return 'Dokumentasi';
  if (purpose === 'team') return 'Implementasi sendiri atau tim';
  return 'Implementasi dengan AI agent';
}

export function isValidDocType(value: string | null | undefined): value is DocumentType {
  return Boolean(value && (CORE_DOC_ORDER as readonly string[]).includes(value));
}

export function formatTimeAgo(iso: string | null, locale: Locale = 'id'): string {
  if (!iso) return locale === 'en' ? 'None yet' : 'Belum ada';
  const s = Math.max(1, (Date.now() - new Date(iso).getTime()) / 1000);
  if (locale === 'en') {
    if (s < 60) return 'just now';
    if (s < 3600) return `${Math.floor(s / 60)}m ago`;
    if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
    return `${Math.floor(s / 86400)}d ago`;
  }
  if (s < 60) return 'baru saja';
  if (s < 3600) return `${Math.floor(s / 60)} mnt lalu`;
  if (s < 86400) return `${Math.floor(s / 3600)} jam lalu`;
  return `${Math.floor(s / 86400)} hari lalu`;
}
