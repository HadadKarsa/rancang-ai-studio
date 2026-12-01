-- 006 - v0.3.1: optional target database engine / ORM per project.
-- Additive and reversible: nullable column, no backfill, no index.
-- NULL lets the AI choose the best fit; explicit value locks Architecture, Database, API, Tasks, and Memory.
ALTER TABLE projects ADD COLUMN database_engine TEXT
  CHECK (database_engine IN ('postgresql','mysql','sqlite','prisma'));
