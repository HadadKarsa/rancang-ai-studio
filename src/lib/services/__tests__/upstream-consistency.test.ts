import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MockLanguageModelV4 } from 'ai/test';

const usage = {
  inputTokens: { total: 100, noCache: 100, cacheRead: 0, cacheWrite: 0 },
  outputTokens: { total: 50, text: 50, reasoning: 0 },
};

let nextFinishReason: 'stop' | 'length' = 'stop';
let nextResponseText = '# Generated';
let failOnCallIndex: number | null = null;
let callIndex = 0;
let capturedPrompts: { system?: string; prompt?: string }[] = [];

function makeModel() {
  return new MockLanguageModelV4({
    doGenerate: async () => {
      const idx = callIndex++;
      const finishReason = failOnCallIndex === idx ? 'length' : nextFinishReason;
      return {
        content: [{ type: 'text' as const, text: `${nextResponseText} #${idx}` }],
        finishReason: { unified: finishReason, raw: finishReason },
        usage,
        warnings: [],
      };
    },
    doStream: async () => {
      const idx = callIndex++;
      const finishReason = failOnCallIndex === idx ? 'length' : nextFinishReason;
      const text = `${nextResponseText} #${idx}`;
      return {
        stream: new ReadableStream({
          start(controller) {
            controller.enqueue({ type: 'stream-start', warnings: [] });
            controller.enqueue({ type: 'text-start', id: 't1' });
            controller.enqueue({ type: 'text-delta', id: 't1', delta: text });
            controller.enqueue({ type: 'text-end', id: 't1' });
            controller.enqueue({
              type: 'finish',
              finishReason: { unified: finishReason, raw: finishReason },
              usage,
            });
            controller.close();
          },
        }),
      };
    },
  });
}

vi.mock('@/lib/llm/registry', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/llm/registry')>();
  return {
    ...actual,
    buildModel: () => makeModel(),
  };
});

vi.mock('@/lib/llm/credentials', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/llm/credentials')>();
  return {
    ...actual,
    resolveProvider: async () => ({
      provider: 'custom' as const,
      modelId: 'mock-model',
      apiKey: 'synthetic-key',
      baseUrl: 'http://127.0.0.1:9/v1',
      presetBaseUrl: null,
      temperature: 0.7,
      maxTokens: 32768,
      topP: 1,
      systemPersona: null,
      presetId: null,
      credentialId: null,
      reasoningEffort: null,
    }),
  };
});

vi.mock('ai', async (importOriginal) => {
  const actual = await importOriginal<typeof import('ai')>();
  return {
    ...actual,
    generateText: (opts: Parameters<typeof actual.generateText>[0]) => {
      capturedPrompts.push({
        system: typeof opts.system === 'string' ? opts.system : undefined,
        prompt: typeof opts.prompt === 'string' ? opts.prompt : undefined,
      });
      return actual.generateText(opts);
    },
    streamText: (opts: Parameters<typeof actual.streamText>[0]) => {
      capturedPrompts.push({
        system: typeof opts.system === 'string' ? opts.system : undefined,
        prompt: typeof opts.prompt === 'string' ? opts.prompt : undefined,
      });
      return actual.streamText(opts);
    },
  };
});

let seq = 0;

async function createSeededProject(databaseEngine: 'postgresql' | 'mysql' | 'sqlite' | 'prisma' | null = null) {
  const { getDb } = await import('@/lib/db/client');
  const { createProjectWithScaffold } = await import('@/lib/db/repositories/projects');
  const db = getDb();
  const n = ++seq;
  const userId = `usr_consistency_${n}`;
  const now = new Date().toISOString();
  await db.execute(
    `INSERT INTO users (id, email, role, auth_provider, created_at, updated_at) VALUES (?, ?, 'owner', 'local', ?, ?)`,
    [userId, `consistency${n}@example.invalid`, now, now],
  );
  const project = await createProjectWithScaffold({
    userId,
    name: `Padel Booking ${n}`,
    description: 'Booking lapangan padel di Jakarta Selatan.',
    purpose: 'ai_agent',
    databaseEngine,
  });
  return { userId, project };
}

describe('upstream consistency, dependency gating, stale tracking, and database engine (v0.3.1)', () => {
  beforeEach(async () => {
    const { runMigrations } = await import('@/lib/db/migrate');
    await runMigrations();
    nextFinishReason = 'stop';
    nextResponseText = '# Spec Output';
    failOnCallIndex = null;
    callIndex = 0;
    capturedPrompts = [];
  });

  it('resumed batch loads already-ready PRD & Architecture from DB into Database prompt', async () => {
    const { userId, project } = await createSeededProject('postgresql');
    const { getDocumentByType, createVersionSnapshot, setDocumentStatus } = await import('@/lib/db/repositories/documents');
    const { generateAllDocumentsStream } = await import('@/lib/services/orchestrator');

    const prd = (await getDocumentByType(project.id, 'prd'))!;
    const arch = (await getDocumentByType(project.id, 'architecture'))!;
    await createVersionSnapshot({
      documentId: prd.id,
      contentMd: '# PRD\nCANONICAL_ENTITY_BOOKING_SLOT_991\nStatus enum: pending_payment, confirmed, cancelled.',
      source: 'initial',
    });
    await setDocumentStatus(prd.id, 'ready');
    await createVersionSnapshot({
      documentId: arch.id,
      contentMd: '# Architecture\nCANONICAL_ARCH_EXCLUSION_CONSTRAINT_772',
      source: 'initial',
    });
    await setDocumentStatus(arch.id, 'ready');

    // Simulate clicking "Continue remaining" for database only
    for await (const _ of generateAllDocumentsStream({
      userId,
      projectId: project.id,
      types: ['database'],
    })) {
      void _;
    }

    expect(capturedPrompts).toHaveLength(1);
    const dbPrompt = capturedPrompts[0]!.prompt ?? '';
    expect(dbPrompt).toContain('LOCKED UPSTREAM SPECIFICATIONS');
    expect(dbPrompt).toContain('CANONICAL_ENTITY_BOOKING_SLOT_991');
    expect(dbPrompt).toContain('CANONICAL_ARCH_EXCLUSION_CONSTRAINT_772');
    expect(dbPrompt).toContain('TARGET DATABASE ENGINE: PostgreSQL');
  });

  it('single-document generation injects all ready upstream documents and selected Prisma ORM', async () => {
    const { userId, project } = await createSeededProject('prisma');
    const { getDocumentByType, createVersionSnapshot, setDocumentStatus } = await import('@/lib/db/repositories/documents');
    const { generateDocumentToString } = await import('@/lib/services/generation');

    const prd = (await getDocumentByType(project.id, 'prd'))!;
    const dbDoc = (await getDocumentByType(project.id, 'database'))!;
    await createVersionSnapshot({ documentId: prd.id, contentMd: 'PRD_MARKER_ALPHA', source: 'initial' });
    await setDocumentStatus(prd.id, 'ready');
    await createVersionSnapshot({ documentId: dbDoc.id, contentMd: 'DB_MODEL_COURT_BOOKING', source: 'initial' });
    await setDocumentStatus(dbDoc.id, 'ready');

    await generateDocumentToString({ userId, projectId: project.id, documentType: 'api' });

    expect(capturedPrompts).toHaveLength(1);
    const apiPrompt = capturedPrompts[0]!.prompt ?? '';
    expect(apiPrompt).toContain('PRD_MARKER_ALPHA');
    expect(apiPrompt).toContain('DB_MODEL_COURT_BOOKING');
    expect(apiPrompt).toContain('TARGET DATABASE ENGINE: Prisma ORM');
  });

  it('dependency gate stops downstream documents when an upstream document truncates', async () => {
    const { userId, project } = await createSeededProject('mysql');
    const { generateAllDocumentsStream } = await import('@/lib/services/orchestrator');
    const { getDocumentByType } = await import('@/lib/db/repositories/documents');

    // Call 0 (prd) succeeds; call 1 (architecture) truncates -> database/api/tasks/memory must NOT run.
    failOnCallIndex = 1;
    const events: { event: string; data: unknown }[] = [];
    for await (const ev of generateAllDocumentsStream({
      userId,
      projectId: project.id,
      types: ['prd', 'architecture', 'database', 'api', 'tasks', 'memory'],
    })) {
      events.push(ev as { event: string; data: unknown });
    }

    expect(capturedPrompts).toHaveLength(2);
    expect((await getDocumentByType(project.id, 'prd'))?.status).toBe('ready');
    expect((await getDocumentByType(project.id, 'architecture'))?.status).toBe('failed');
    expect((await getDocumentByType(project.id, 'database'))?.status).toBe('pending');
    expect((await getDocumentByType(project.id, 'memory'))?.status).toBe('pending');
  });

  it('marks older ready downstream documents as stale when an upstream document is regenerated', async () => {
    const { userId, project } = await createSeededProject('sqlite');
    const { getDocumentByType, createVersionSnapshot, setDocumentStatus } = await import('@/lib/db/repositories/documents');
    const { generateAllDocumentsStream } = await import('@/lib/services/orchestrator');

    // Pre-existing ready Memory from an earlier run
    const mem = (await getDocumentByType(project.id, 'memory'))!;
    await createVersionSnapshot({ documentId: mem.id, contentMd: '# Old Memory', source: 'initial' });
    await setDocumentStatus(mem.id, 'ready');

    // Generate Database -> Memory must become stale so it cannot export out of sync
    for await (const _ of generateAllDocumentsStream({
      userId,
      projectId: project.id,
      types: ['database'],
    })) {
      void _;
    }

    expect((await getDocumentByType(project.id, 'database'))?.status).toBe('ready');
    expect((await getDocumentByType(project.id, 'memory'))?.status).toBe('stale');
  });
});
