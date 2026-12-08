#!/usr/bin/env bash
# =============================================================================
# bootstrap-app.sh — run ONCE on the VM, after cloud-init has finished.
#   sudo bash /tmp/server/scripts/bootstrap-app.sh
# It:
#   1. secures MySQL and creates the app database + user (random password)
#   2. writes /etc/jawai/backend.env with the generated secrets
#   3. installs the Nginx site, systemd unit and nightly backup cron
#   4. lets the "jawai" user restart its own service (used by GitHub Actions)
#   5. adds a deploy SSH key for GitHub Actions to log in as "jawai"
# Safe to re-run: it never overwrites an existing backend.env or DB password.
# =============================================================================
set -euo pipefail
[[ $EUID -eq 0 ]] || { echo "Run with sudo"; exit 1; }
# Cloud on Fire VPS: no cloud-init run to wait for (Azure-only step removed).

SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"   # .../server
DB_NAME=jawai
DB_USER=jawai_app
ENV_FILE=/etc/jawai/backend.env

log() { printf '\n\033[1;36m==> %s\033[0m\n' "$*"; }
rand() { openssl rand -base64 48 | tr -dc 'A-Za-z0-9' | head -c "$1"; }

# ---------- 1. MySQL ---------------------------------------------------------
log "MySQL: database '${DB_NAME}' and user '${DB_USER}'@localhost"
if [[ -f "$ENV_FILE" ]]; then
  DB_PASS=$(grep '^DB_PASSWORD=' "$ENV_FILE" | cut -d= -f2-)
else
  DB_PASS=$(rand 32)
fi
# On Ubuntu, MySQL root logs in via the OS root account (auth_socket), so no
# root password is needed or stored. We remove the anonymous users + test DB.
mysql <<SQL
DELETE FROM mysql.user WHERE User='';
DROP DATABASE IF EXISTS test;
CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS '${DB_USER}'@'localhost' IDENTIFIED BY '${DB_PASS}';
ALTER USER '${DB_USER}'@'localhost' IDENTIFIED BY '${DB_PASS}';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX, DROP, REFERENCES, LOCK TABLES
  ON \`${DB_NAME}\`.* TO '${DB_USER}'@'localhost';
FLUSH PRIVILEGES;
SQL

# ---------- 2. env file ------------------------------------------------------
if [[ ! -f "$ENV_FILE" ]]; then
  log "Writing ${ENV_FILE}"
  sed -e "s|^DB_PASSWORD=.*|DB_PASSWORD=${DB_PASS}|" \
      -e "s|^JWT_SECRET=.*|JWT_SECRET=$(rand 64)|" \
      "${SRC}/env/backend.env.example" > "$ENV_FILE"
else
  log "${ENV_FILE} already exists — leaving it alone"
fi
chown root:jawai "$ENV_FILE"
chmod 640 "$ENV_FILE"

# ---------- 3. Nginx, systemd, backups ----------------------------------------
log "Nginx site"
install -m 644 "${SRC}/nginx/jawaiunfiltered.conf" /etc/nginx/sites-available/jawaiunfiltered.conf
ln -sf /etc/nginx/sites-available/jawaiunfiltered.conf /etc/nginx/sites-enabled/jawaiunfiltered.conf
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl reload nginx

log "systemd unit"
install -m 644 "${SRC}/systemd/jawai-backend.service" /etc/systemd/system/jawai-backend.service
systemctl daemon-reload
systemctl enable jawai-backend   # started by the first deploy, once code exists

log "Nightly backup at 02:30 IST"
install -m 750 "${SRC}/scripts/backup.sh" /usr/local/bin/jawai-backup
timedatectl set-timezone Asia/Kolkata
cat > /etc/cron.d/jawai-backup <<'CRON'
30 2 * * * root /usr/local/bin/jawai-backup >> /var/log/jawai-backup.log 2>&1
CRON

# ---------- 4. let the app user restart only its own service ----------------
log "sudo rule: jawai may restart jawai-backend (nothing else)"
cat > /etc/sudoers.d/jawai-deploy <<'SUDO'
jawai ALL=(root) NOPASSWD: /usr/bin/systemctl restart jawai-backend, /usr/bin/systemctl status jawai-backend, /usr/bin/systemctl is-active jawai-backend
SUDO
chmod 440 /etc/sudoers.d/jawai-deploy
visudo -cf /etc/sudoers.d/jawai-deploy

# ---------- 5. deploy key for GitHub Actions ----------------------------------
KEY=/srv/jawai/.ssh/github_deploy
if [[ ! -f "$KEY" ]]; then
  log "Generating deploy key for GitHub Actions"
  install -d -m 700 -o jawai -g jawai /srv/jawai/.ssh
  sudo -u jawai ssh-keygen -t ed25519 -N '' -C 'github-actions-deploy' -f "$KEY" >/dev/null
  cat "${KEY}.pub" >> /srv/jawai/.ssh/authorized_keys
  chown jawai:jawai /srv/jawai/.ssh/authorized_keys
  chmod 600 /srv/jawai/.ssh/authorized_keys
fi

# Cloud on Fire VPS public IP (Azure metadata lookup removed).
IP=31.42.125.81

cat <<EOF

=====================================================================
 Bootstrap done.

 1) Add these GitHub repo secrets (Settings > Secrets and variables > Actions):
      AZURE_VM_HOST         ${IP}
      AZURE_VM_SSH_KEY      contents of ${KEY}   (print: sudo cat ${KEY})
      AZURE_VM_KNOWN_HOSTS  output of:  ssh-keyscan -t ed25519 ${IP}
    Then delete the private key from the VM:  sudo shred -u ${KEY}

 2) Put your Resend key + email in ${ENV_FILE}:
      sudo nano ${ENV_FILE}

 3) Import your data from cPanel (see the guide, "Migrate data"):
      mysql -u ${DB_USER} -p ${DB_NAME} < dump.sql
      (password is DB_PASSWORD in ${ENV_FILE})

 4) Push to main -> GitHub Actions deploys and starts the backend.
=====================================================================
EOF
