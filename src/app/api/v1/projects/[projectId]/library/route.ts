import { withRoute } from '@/lib/api/middleware';
import { assertProjectOwnership } from '@/lib/services/interview';
import { listCurrentVersionsForProject, listDocuments } from '@/lib/db/repositories/documents';
import { createLibraryItem, type LibraryItem } from '@/lib/db/repositories/library';
import { CANONICAL_CORE_ORDER } from '@/lib/services/upstreamContext';
import { DOCUMENT_META } from '@/lib/documents/types';
import { ConflictError } from '@/lib/errors';

/**
 * POST /api/v1/projects/:projectId/library — bulk save all generated core documents
 * of a project into the user's Library in one request (v0.3.1).
 */
export const POST = withRoute(async (ctx) => {
  const projectId = ctx.params.get('projectId');
  await assertProjectOwnership(ctx.session.user.id, projectId);

  const [docs, versions] = await Promise.all([
    listDocuments(projectId),
    listCurrentVersionsForProject(projectId),
  ]);

  const byType = new Map(docs.map((d) => [d.type, d]));
  const saved: LibraryItem[] = [];

  for (const type of CANONICAL_CORE_ORDER) {
    const doc = byType.get(type);
    const version = versions.get(type);
    const payload = version?.contentMd?.trim();
    if (!doc || !payload) continue;

    const item = await createLibraryItem({
      userId: ctx.session.user.id,
      kind: 'document',
      title: doc.title || DOCUMENT_META[type].label,
      projectId,
      documentId: doc.id,
      payload,
    });
    saved.push(item);
  }

  if (saved.length === 0) {
    throw new ConflictError('Belum ada dokumen siap untuk disimpan ke Library.');
  }

  return Response.json({ savedCount: saved.length, items: saved }, { status: 201 });
}, { bucket: 'write', idempotent: true });

export const dynamic = 'force-dynamic';
