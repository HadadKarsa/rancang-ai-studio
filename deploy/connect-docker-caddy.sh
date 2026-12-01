#!/usr/bin/env bash
set -euo pipefail

# Connect Rencang-Rancang systemd service (172.18.0.1:3100) to Docker Caddy (/srv/stack/Caddyfile)
# Usage: sudo bash /srv/nouride/.nouride/workspace/shared/projects/rancang-ai/deploy/connect-docker-caddy.sh

if [[ "${EUID:-$(id -u)}" -ne 0 ]]; then
  echo "Error: run with sudo: sudo bash $0" >&2
  exit 1
fi

APP_DIR="/srv/nouride/.nouride/workspace/shared/projects/rancang-ai"
DEPLOY_DIR="${APP_DIR}/deploy"
DOMAIN="rencang-rancang.hddkrsa.my.id"
SERVICE_NAME="rencang-rancang"
CADDYFILE="/srv/stack/Caddyfile"
DOCKER_GATEWAY="172.18.0.1"
DOCKER_SUBNET="172.18.0.0/16"

echo "==> [1/4] Updating systemd service to bind ${DOCKER_GATEWAY}:3100..."
install -m 0644 "${DEPLOY_DIR}/${SERVICE_NAME}.service" "/etc/systemd/system/${SERVICE_NAME}.service"
systemctl daemon-reload
systemctl restart "${SERVICE_NAME}"
sleep 2

if ! curl -fsS "http://${DOCKER_GATEWAY}:3100/api/v1/auth/providers" >/dev/null; then
  echo "Error: ${SERVICE_NAME} did not respond on http://${DOCKER_GATEWAY}:3100" >&2
  journalctl -u "${SERVICE_NAME}" -n 30 --no-pager >&2 || true
  exit 1
fi
echo "    OK: ${SERVICE_NAME} listening on http://${DOCKER_GATEWAY}:3100 (internal Docker bridge only)."

echo "==> [2/4] Ensuring firewall allows Docker bridge -> ${DOCKER_GATEWAY}:3100..."
if command -v ufw >/dev/null 2>&1 && ufw status | grep -q "Status: active"; then
  ufw allow from "${DOCKER_SUBNET}" to "${DOCKER_GATEWAY}" port 3100 proto tcp comment 'rencang-rancang docker caddy' >/dev/null
  echo "    OK: UFW rule ensured for ${DOCKER_SUBNET} -> ${DOCKER_GATEWAY}:3100."
else
  echo "    UFW not active; skipping."
fi

echo "==> [3/4] Updating ${CADDYFILE} and reloading Docker container 'caddy'..."
if [[ ! -f "${CADDYFILE}" ]]; then
  echo "Error: ${CADDYFILE} not found." >&2
  exit 1
fi

BACKUP="${CADDYFILE}.bak.$(date -u +%Y%m%dT%H%M%SZ)"
cp -a "${CADDYFILE}" "${BACKUP}"
echo "    Backup saved: ${BACKUP}"

if grep -q "${DOMAIN}" "${CADDYFILE}"; then
  echo "    ${DOMAIN} already present in ${CADDYFILE}; skipping append."
else
  printf '\n' >> "${CADDYFILE}"
  cat "${DEPLOY_DIR}/Caddyfile.snippet" >> "${CADDYFILE}"
  echo "    Appended ${DOMAIN} block to ${CADDYFILE}."
fi

if ! docker exec caddy caddy validate --config /etc/caddy/Caddyfile; then
  echo "Error: Caddyfile validation failed! Restoring backup ${BACKUP}..." >&2
  cp -a "${BACKUP}" "${CADDYFILE}"
  exit 1
fi

docker exec caddy caddy reload --config /etc/caddy/Caddyfile
echo "    OK: Caddy reloaded cleanly."

echo "==> [4/4] Waiting for HTTPS certificate and verifying https://${DOMAIN}..."
for i in 1 2 3 4 5 6 7 8; do
  if RESP="$(curl -fsS --max-time 8 "https://${DOMAIN}/api/v1/auth/providers" 2>/dev/null)"; then
    echo "    Response: ${RESP}"
    echo "LIVE: https://${DOMAIN}"
    exit 0
  fi
  echo "    Attempt ${i}/8: waiting for TLS provisioning..."
  sleep 3
done

echo "Warning: HTTPS check timed out (Let's Encrypt may still be issuing the cert)." >&2
echo "Check Caddy logs with: sudo docker logs --tail 30 caddy" >&2
exit 1
