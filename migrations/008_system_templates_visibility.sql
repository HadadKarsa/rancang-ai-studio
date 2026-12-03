-- 008_system_templates_visibility.sql
-- Mark the 4 seeded starter templates as system templates (is_system = 1)
-- so every authenticated user (not only the local owner) receives quick-start templates.
UPDATE project_templates
SET is_system = 1
WHERE is_system = 0
  AND (
    slug = 'b2b-micro-saas' OR slug LIKE 'b2b-micro-saas-%'
    OR slug = 'mobile-marketplace' OR slug LIKE 'mobile-marketplace-%'
    OR slug = 'ai-agent-tool' OR slug LIKE 'ai-agent-tool-%'
    OR slug = 'internal-ops-dashboard' OR slug LIKE 'internal-ops-dashboard-%'
  );
