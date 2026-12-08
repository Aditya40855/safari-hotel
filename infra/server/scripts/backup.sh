#!/usr/bin/env bash
# =============================================================================
# jawai-backup — nightly database dump + weekly uploads archive, kept 14 days.
# Installed to /usr/local/bin/jawai-backup and run by /etc/cron.d/jawai-backup.
# These copies live ON the VM, so they protect against mistakes, not against
# losing the VM. Copy them off the box too (see guide: Azure Blob Storage).
# =============================================================================
set -euo pipefail
DIR=/srv/jawai/backups
STAMP=$(date +%F_%H%M)
KEEP_DAYS=14

mkdir -p "$DIR"
# --single-transaction: consistent dump without locking InnoDB tables.
mysqldump --single-transaction --routines --triggers --no-tablespaces jawai \
  | gzip -9 > "${DIR}/db_${STAMP}.sql.gz"

# Uploaded images, once a week (Sunday).
if [[ $(date +%u) -eq 7 ]]; then
  tar -C /srv/jawai/public_html -czf "${DIR}/uploads_${STAMP}.tar.gz" uploads
fi

find "$DIR" -type f -mtime +"$KEEP_DAYS" -delete
chmod 600 "$DIR"/*
echo "$(date -Is) backup ok: $(ls -1 "$DIR" | wc -l) files, $(du -sh "$DIR" | cut -f1)"
