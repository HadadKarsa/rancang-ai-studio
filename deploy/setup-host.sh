#!/usr/bin/env bash
set -euo pipefail

# Host deployment script for Rencang-Rancang (run as root via sudo)
# Usage: sudo bash /srv/nouride/.nouride/workspace/shared/projects/rancang-ai/deploy/setup-host.sh

if [[ "${EUID:-$(id -u)}" -ne 0 ]]; then
  echo "Error: run this script with sudo: sudo bash $0" >&2
  exit 1
fi

APP_DIR="/srv/nouride/.nouride/workspace/shared/projects/rancang-ai"
DEPLOY_DIR="${APP_DIR}/deploy"
DOMAIN="rencang-rancang.hddkrsa.my.id"
SERVICE_NAME="rencang-rancang"

echo "==> [1/3] Installing systemd service (${SERVICE_NAME})..."
install -m 0644 "${DEPLOY_DIR}/${SERVICE_NAME}.service" "/etc/systemd/system/${SERVICE_NAME}.service"
systemctl daemon-reload

# Stop any temporary non-systemd preview process bound to port 3100 before systemd takes over.
if ! systemctl is-active --quiet "${SERVICE_NAME}"; then
  PREVIEW_PIDS="$(ss -tlnp 'sport = :3100' 2>/dev/null | sed -n 's/.*pid=\([0-9]\+\).*/\1/p' | sort -u || true)"
  if [[ -n "${PREVIEW_PIDS}" ]]; then
    echo "    Stopping temporary preview process on port 3100 (PID: ${PREVIEW_PIDS})..."
    kill ${PREVIEW_PIDS} 2>/dev/null || true
    sleep 2
  fi
fi

systemctl enable --now "${SERVICE_NAME}"
systemctl restart "${SERVICE_NAME}"
sleep 2

if ! curl -fsS http://127.0.0.1:3100/api/v1/auth/providers >/dev/null; then
  echo "Error: ${SERVICE_NAME} failed to respond on 127.0.0.1:3100" >&2
  journalctl -u "${SERVICE_NAME}" -n 30 --no-pager >&2 || true
  exit 1
fi
echo "    OK: ${SERVICE_NAME} is active on 127.0.0.1:3100."

echo "==> [2/3] Detecting existing reverse proxy on ports 80/443..."
PROXY_INFO="$(ss -tlnp '( sport = :80 or sport = :443 )' 2>/dev/null || true)"

if echo "${PROXY_INFO}" | grep -qi "caddy"; then
  echo "    Detected Caddy already listening on 80/443."
  if [[ -d /etc/caddy/conf.d ]]; then
    install -m 0644 "${DEPLOY_DIR}/Caddyfile.snippet" "/etc/caddy/conf.d/${SERVICE_NAME}.caddy"
    caddy validate --config /etc/caddy/Caddyfile
    systemctl reload caddy
    echo "    OK: Added /etc/caddy/conf.d/${SERVICE_NAME}.caddy and reloaded Caddy."
  elif [[ -f /etc/caddy/Caddyfile ]]; then
    if ! grep -q "${DOMAIN}" /etc/caddy/Caddyfile; then
      printf '\n' >> /etc/caddy/Caddyfile
      cat "${DEPLOY_DIR}/Caddyfile.snippet" >> /etc/caddy/Caddyfile
    fi
    caddy validate --config /etc/caddy/Caddyfile
    systemctl reload caddy
    echo "    OK: Updated /etc/caddy/Caddyfile and reloaded Caddy."
  else
    echo "    Caddy is running with a custom config path. Add ${DEPLOY_DIR}/Caddyfile.snippet manually and reload Caddy."
  fi
elif echo "${PROXY_INFO}" | grep -qi "nginx"; then
  echo "    Detected Nginx already listening on 80/443."
  if [[ -d /etc/nginx/sites-available && -d /etc/nginx/sites-enabled ]]; then
    install -m 0644 "${DEPLOY_DIR}/nginx-rencang-rancang.conf" "/etc/nginx/sites-available/${SERVICE_NAME}"
    ln -sfn "/etc/nginx/sites-available/${SERVICE_NAME}" "/etc/nginx/sites-enabled/${SERVICE_NAME}"
  else
    install -m 0644 "${DEPLOY_DIR}/nginx-rencang-rancang.conf" "/etc/nginx/conf.d/${SERVICE_NAME}.conf"
  fi
  nginx -t && systemctl reload nginx
  echo "    OK: Nginx site configured and reloaded."
  if command -v certbot >/dev/null 2>&1; then
    echo "    Running certbot for HTTPS certificate..."
    certbot --nginx -d "${DOMAIN}" --non-interactive --agree-tos --register-unsafely-without-email --redirect || \
      echo "    Note: run 'sudo certbot --nginx -d ${DOMAIN}' interactively if certbot needs an email."
  else
    echo "    Install certbot and run: sudo certbot --nginx -d ${DOMAIN}"
  fi
elif [[ -n "$(echo "${PROXY_INFO}" | grep LISTEN || true)" ]]; then
  echo "    Detected another reverse proxy already listening on ports 80/443:"
  echo "${PROXY_INFO}" | grep LISTEN
  echo "    Did NOT overwrite it. Add a route for https://${DOMAIN} -> http://127.0.0.1:3100 (SSE buffering disabled)."
  echo "    Reference templates:"
  echo "      - Caddy:   ${DEPLOY_DIR}/Caddyfile.snippet"
  echo "      - Nginx:   ${DEPLOY_DIR}/nginx-rencang-rancang.conf"
  echo "      - Traefik: ${DEPLOY_DIR}/traefik-rencang-rancang.yml"
else
  echo "    No listener found on 80/443. Installing Caddy..."
  apt-get update -y
  apt-get install -y debian-keyring debian-archive-keyring apt-transport-https curl
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | tee /etc/apt/sources.list.d/caddy-stable.list >/dev/null
  apt-get update -y
  apt-get install -y caddy
  install -m 0644 "${DEPLOY_DIR}/Caddyfile.snippet" /etc/caddy/Caddyfile
  if command -v ufw >/dev/null 2>&1 && ufw status | grep -q "Status: active"; then
    ufw allow 80/tcp
    ufw allow 443/tcp
  fi
  systemctl enable --now caddy
  systemctl reload caddy
  echo "    OK: Caddy installed and serving https://${DOMAIN}."
fi

echo "==> [3/3] Checking live endpoint..."
if curl -fsS "https://${DOMAIN}/api/v1/auth/providers"; then
  echo ""
  echo "LIVE: https://${DOMAIN}"
else
  echo ""
  echo "Backend is live on http://127.0.0.1:3100. Verify reverse proxy route for https://${DOMAIN}."
fi
