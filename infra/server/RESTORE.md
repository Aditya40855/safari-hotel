# Restoring Jawai Unfiltered from a backup

Backups are made every night at 02:30 by `/usr/local/bin/jawai-backup`
(`infra/server/scripts/backup.sh`):

| What | Where | Kept |
|---|---|---|
| Database (`db_<date>.sql.gz`, nightly) | `/srv/jawai/backups` on the server | 14 days |
| Uploaded photos (`uploads_<date>.tar.gz`, Sundays) | same | 14 days |
| The same files, encrypted (`*.enc`) | Server Telegram bot chat | forever |

The website code itself is on GitHub, and secrets are in `/etc/jawai/backend.env`
(keep your own copy of the values somewhere safe, such as a password manager).

## You need

- `jawai-backup-passphrase.txt`, the password file for the encrypted copies. The
  server has it at `/etc/jawai/backup-passphrase`. Keep your own copy safe (Mac
  and a password manager or USB stick). **Without it the Telegram copies cannot
  be opened.**
- The backup file: from `/srv/jawai/backups`, or download the newest
  `db_….sql.gz.enc` (and `uploads_….tar.gz.enc`) from the Telegram chat.

## 1. Unlock an encrypted copy (Mac Terminal, or the server)

```bash
cd ~/Downloads
openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 -md sha256 \
  -pass file:jawai-backup-passphrase.txt \
  -in db_2026-12-14_0230.sql.gz.enc -out db_2026-12-14_0230.sql.gz
```

A file sent in parts (`….enc.part-00`, `-01`, …) is joined first:
`cat name.enc.part-* > name.enc`

"bad decrypt" means the wrong password file.

## 2. Put the database back (on the server)

Stop the backend first, so nothing writes while you restore:

```bash
systemctl stop jawai-backend
mysqldump --single-transaction jawai | gzip > /root/before-restore-$(date +%F_%H%M).sql.gz  # safety copy
gunzip -c db_2026-12-14_0230.sql.gz | mysql jawai
systemctl start jawai-backend
```

This replaces the tables in the dump with the backed-up versions. Anything saved
after that backup (new bookings, reviews) is lost, so check the admin pages and
Telegram messages for anything newer.

## 3. Put the photos back

```bash
tar -C /srv/jawai/public_html -xzf uploads_2026-12-13_0230.tar.gz
chown -R jawai:jawai /srv/jawai/public_html/uploads
```

## 4. A brand-new server

1. Set it up with the `infra/` kit (see `infra/server/scripts/bootstrap-app.sh`),
   restore `/etc/jawai/backend.env` from your saved copy, and copy the
   passphrase file to `/etc/jawai/backup-passphrase` (`chmod 600`).
2. Restore the database (step 2) and photos (step 3).
3. Rebuild the website: `sudo -u jawai jawai-rebuild-site --force`.

## Test it now and then

Once every few months: download the newest `db_….sql.gz.enc` from Telegram,
unlock it on the Mac (step 1) and check it opens with `gunzip -c … | head`.
A backup nobody has tried to restore is only a hope.
