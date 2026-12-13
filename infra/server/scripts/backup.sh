#!/usr/bin/env bash
# =============================================================================
# jawai-backup: nightly database dump + weekly uploads archive.
# Installed to /usr/local/bin/jawai-backup, run by /etc/cron.d/jawai-backup
# at 02:30 as root. Log: /var/log/jawai-backup.log
#
# 1. On the server: /srv/jawai/backups, kept 14 days (undo mistakes fast).
# 2. Off the server: the same files, ENCRYPTED, are sent to the server
#    Telegram bot chat, which keeps them for good (survives losing the VPS).
#    Encryption: AES-256 with the passphrase in /etc/jawai/backup-passphrase
#    (root only). The owner keeps a copy of that file on their Mac; without
#    it the Telegram copies cannot be opened. No passphrase file = no
#    off-site copy (the local backup still runs, and Telegram says so).
# 3. If anything fails, the server bot gets an alert.
#
# Restore (on a Mac or the server), see infra/server/RESTORE.md:
#   openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 -md sha256 \
#     -pass file:jawai-backup-passphrase.txt -in db_....sql.gz.enc | gunzip > db.sql
# =============================================================================
set -euo pipefail
DIR=/srv/jawai/backups
UPLOADS_PARENT=/srv/jawai/public_html
STAMP=$(date +%F_%H%M)
KEEP_DAYS=14
ENV_FILE=/etc/jawai/backend.env
PASS_FILE=/etc/jawai/backup-passphrase
TG_MAX=$((45 * 1024 * 1024))   # Telegram bots may send files up to 50 MB

# Telegram settings from backend.env (read, never printed).
envval() { grep -E "^$1=" "$ENV_FILE" 2>/dev/null | tail -1 | cut -d= -f2- | tr -d '\r' | sed -e 's/^"//' -e 's/"$//'; }
TG_TOKEN=$(envval TELEGRAM_SERVER_BOT_TOKEN); [[ -n "$TG_TOKEN" ]] || TG_TOKEN=$(envval TELEGRAM_BOT_TOKEN)
TG_CHAT=$(envval TELEGRAM_SERVER_CHAT_ID);    [[ -n "$TG_CHAT" ]]  || TG_CHAT=$(envval TELEGRAM_CHAT_ID)
TG_CHAT=${TG_CHAT%%,*}

tg_text() {
  [[ -n "$TG_TOKEN" && -n "$TG_CHAT" ]] || return 0
  curl -sS -m 30 -o /dev/null "https://api.telegram.org/bot${TG_TOKEN}/sendMessage" \
    --data-urlencode "chat_id=${TG_CHAT}" --data-urlencode "text=$1" || true
}
tg_file() { # path caption -> 0 if Telegram accepted it
  [[ -n "$TG_TOKEN" && -n "$TG_CHAT" ]] || return 1
  curl -sS -m 300 -o /tmp/jawai-backup-tg.json "https://api.telegram.org/bot${TG_TOKEN}/sendDocument" \
    -F "chat_id=${TG_CHAT}" -F "disable_notification=true" --form-string "caption=$2" -F "document=@$1" \
    && grep -q '"ok":true' /tmp/jawai-backup-tg.json
}

trap 'tg_text "🔴 Jawai backup FAILED on $(hostname) at line $LINENO. Check /var/log/jawai-backup.log"' ERR

mkdir -p "$DIR"
# --single-transaction: consistent dump without locking InnoDB tables.
DB_FILE="${DIR}/db_${STAMP}.sql.gz"
mysqldump --single-transaction --routines --triggers --no-tablespaces jawai | gzip -9 > "$DB_FILE"
[[ $(stat -c %s "$DB_FILE") -gt 200 ]] || { echo "database dump looks empty"; false; }
FILES=("$DB_FILE")

# Uploaded photos once a week (Sunday), or when there is no copy yet.
if [[ $(date +%u) -eq 7 ]] || ! ls "$DIR"/uploads_*.tar.gz >/dev/null 2>&1; then
  UP_FILE="${DIR}/uploads_${STAMP}.tar.gz"
  tar -C "$UPLOADS_PARENT" -czf "$UP_FILE" uploads
  FILES+=("$UP_FILE")
fi

find "$DIR" -type f -mtime +"$KEEP_DAYS" -delete
chmod 600 "$DIR"/*
echo "$(date -Is) backup ok: $(ls -1 "$DIR" | wc -l) files, $(du -sh "$DIR" | cut -f1)"

# ---- Off-site copy -----------------------------------------------------------
if [[ ! -s "$PASS_FILE" ]]; then
  echo "$(date -Is) off-site copy skipped: no $PASS_FILE"
  if [[ $(date +%u) -eq 1 ]]; then tg_text "⚠️ Jawai backups are only on the server: off-site copy not set up ($PASS_FILE missing)."; fi
  exit 0
fi

TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
sent=0
for f in "${FILES[@]}"; do
  name=$(basename "$f")
  enc="$TMP/${name}.enc"
  openssl enc -aes-256-cbc -pbkdf2 -iter 200000 -md sha256 -salt -pass "file:$PASS_FILE" -in "$f" -out "$enc"
  size=$(stat -c %s "$enc")
  if (( size <= TG_MAX )); then
    tg_file "$enc" "🗄 ${name}.enc · $(numfmt --to=iec "$size") · encrypted backup" || { echo "telegram upload failed: $name"; false; }
  else
    # Too big for one message: send in parts. Rejoin with: cat name.enc.part-* > name.enc
    split -b "$TG_MAX" -d "$enc" "${enc}.part-"
    for part in "${enc}".part-*; do
      tg_file "$part" "🗄 $(basename "$part") · part of ${name}.enc (join with cat)" || { echo "telegram upload failed: $part"; false; }
    done
  fi
  sent=$((sent + 1))
done
echo "$(date -Is) off-site ok: ${sent} encrypted file(s) sent to Telegram"
