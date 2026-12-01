#!/usr/bin/env bash
set -euo pipefail

# Safe online SQLite backup for Rencang-Rancang (WAL-safe via Node libsql/copy or sqlite3 .backup)
# Usage: bash /srv/nouride/.nouride/workspace/shared/projects/rancang-ai/deploy/backup-db.sh [backup_dir]

APP_DIR="/srv/nouride/.nouride/workspace/shared/projects/rancang-ai"
DB_PATH="${APP_DIR}/data/rancang.db"
BACKUP_DIR="${1:-${APP_DIR}/data/backups}"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
OUT_FILE="${BACKUP_DIR}/rancang-${STAMP}.db"

mkdir -p "${BACKUP_DIR}"

if command -v sqlite3 >/dev/null 2>&1; then
  sqlite3 "${DB_PATH}" ".backup '${OUT_FILE}'"
else
  # Fallback: VACUUM INTO creates a clean, consistent standalone snapshot without stopping the app.
  NODE_BIN="${NODE_BIN:-$(command -v node || echo /srv/nouride/.nouride/workspace/private/agy1/.local/bin/node)}"
  "${NODE_BIN}" -e '
    const { createClient } = require(process.argv[1]);
    (async () => {
      const db = createClient({ url: "file:" + process.argv[2] });
      const escaped = process.argv[3].replace(/\x27/g, "\x27\x27");
      await db.execute(`VACUUM INTO \x27${escaped}\x27`);
      await db.close();
    })().catch((err) => { console.error(err); process.exit(1); });
  ' "${APP_DIR}/node_modules/@libsql/client" "${DB_PATH}" "${OUT_FILE}"
fi

# Keep last 14 backups
ls -1t "${BACKUP_DIR}"/rancang-*.db 2>/dev/null | tail -n +15 | xargs -r rm -f
echo "Backup saved: ${OUT_FILE}"
