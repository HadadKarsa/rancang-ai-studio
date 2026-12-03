import { beforeEach, describe, expect, it } from 'vitest';
import { createClient } from '@libsql/client';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { setDbForTest, query } from '@/lib/db/client';
import { runMigrations } from '@/lib/db/migrate';
import {
  createTemplate,
  deleteTemplate,
  getTemplateById,
  listTemplates,
  updateTemplate,
} from '@/lib/db/repositories/templates';

const MIGRATIONS_DIR = path.resolve(__dirname, '../../../../migrations');

async function seedUser(id: string, role: 'owner' | 'member') {
  const now = new Date().toISOString();
  await query(
    `INSERT INTO users (id, email, name, role, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)`,
    [id, `${id}@example.invalid`, `User ${id}`, role, now, now],
  );
}

describe('migration 008 & starter templates visibility', () => {
  beforeEach(() => {
    const client = createClient({ url: ':memory:' });
    setDbForTest(client);
  });

  it('promotes the 4 seeded starter templates to system templates for member users without exposing private owner templates', async () => {
    const client = createClient({ url: ':memory:' });
    setDbForTest(client);

    await client.execute(`CREATE TABLE IF NOT EXISTS _migrations (
      id TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL
    )`);

    const files = (await readdir(MIGRATIONS_DIR)).filter((f) => f.endsWith('.sql')).sort();
    for (const file of files) {
      if (file >= '008_') continue;
      const sql = await readFile(path.join(MIGRATIONS_DIR, file), 'utf8');
      await client.executeMultiple(sql);
      await client.execute({
        sql: 'INSERT INTO _migrations (id, applied_at) VALUES (?, ?)',
        args: [file, new Date().toISOString()],
      });
    }

    await seedUser('usr_owner', 'owner');
    await seedUser('usr_member', 'member');

    // Simulate legacy v0.3.2 seed where starter templates had is_system = 0 & owner_user_id = owner.
    const starters = [
      'B2B Micro-SaaS',
      'Mobile Marketplace',
      'AI Agent Tool',
      'Internal Ops Dashboard',
    ];
    for (const name of starters) {
      await createTemplate({ userId: 'usr_owner', name, description: `${name} desc` });
    }
    const privateTpl = await createTemplate({
      userId: 'usr_owner',
      name: 'Owner Private Blueprint',
      description: 'Should stay private to owner',
    });

    // Before migration 008, non-owner member sees nothing.
    expect(await listTemplates('usr_member')).toEqual([]);

    // Run migration 008 via actual runner.
    const applied = await runMigrations(MIGRATIONS_DIR);
    expect(applied).toEqual(['008_system_templates_visibility.sql']);

    const memberTemplates = await listTemplates('usr_member');
    expect(memberTemplates.map((t) => t.name).sort()).toEqual([...starters].sort());
    expect(memberTemplates.every((t) => t.isSystem)).toBe(true);
    expect(memberTemplates.some((t) => t.id === privateTpl.id)).toBe(false);

    const ownerTemplates = await listTemplates('usr_owner');
    expect(ownerTemplates).toHaveLength(5);
    expect(ownerTemplates.some((t) => t.id === privateTpl.id && !t.isSystem)).toBe(true);

    // System templates remain protected from update/delete even by owner or member.
    const firstStarter = memberTemplates[0];
    expect(firstStarter).toBeDefined();
    if (!firstStarter) throw new Error('expected at least one starter template');
    await updateTemplate(firstStarter.id, 'usr_member', { name: 'Hacked' });
    await deleteTemplate(firstStarter.id, 'usr_member');
    const refreshed = await getTemplateById(firstStarter.id);
    expect(refreshed?.name).toBe(firstStarter.name);
  });

  it('creates fresh system templates with isSystem=true and ownerUserId=null', async () => {
    await runMigrations(MIGRATIONS_DIR);
    await seedUser('usr_owner', 'owner');
    await seedUser('usr_member', 'member');

    const sysTpl = await createTemplate({
      userId: 'usr_owner',
      slug: 'b2b-micro-saas',
      isSystem: true,
      name: 'B2B Micro-SaaS',
      description: 'Starter SaaS',
    });

    expect(sysTpl.slug).toBe('b2b-micro-saas');
    expect(sysTpl.isSystem).toBe(true);
    expect(sysTpl.ownerUserId).toBeNull();

    const memberVisible = await listTemplates('usr_member');
    expect(memberVisible).toHaveLength(1);
    expect(memberVisible[0]?.id).toBe(sysTpl.id);
  });
});
