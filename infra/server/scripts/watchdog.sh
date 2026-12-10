#!/usr/bin/env bash
# Jawai Unfiltered server watchdog. Runs every 5 minutes from cron as root:
#   /etc/cron.d/jawai-watchdog:  */5 * * * * root /usr/local/bin/jawai-watchdog
#
# Server bot (TELEGRAM_SERVER_BOT_TOKEN):
#   website / API down and back up, a service stopped, backend crash-restarts,
#   disk nearly full, nightly backup missing, certificate expiring,
#   plus a short "all OK" every morning at 8.
# Security bot (TELEGRAM_SECURITY_BOT_TOKEN):
#   server login with an unknown key or a password (instant),
#   known-key logins and failed SSH attempts in the morning summary.
#
# Settings come from /etc/jawai/backend.env. Known SSH keys (fingerprint and a
# name, one per line) are listed in /etc/jawai/ssh-known-keys.
# Test without waiting for cron:  jawai-watchdog --test   (sends both summaries now)
set -uo pipefail

ENV_FILE=/etc/jawai/backend.env
KNOWN_KEYS=/etc/jawai/ssh-known-keys
STATE=/var/lib/jawai-watchdog
SITE_URL=https://www.jawaiunfiltered.com/
API_URL=https://api.jawaiunfiltered.com/health
BACKUP_DIR=/srv/jawai/backups
SERVICES="jawai-backend nginx mysql"
DISK_WARN=85
mkdir -p "$STATE"
chmod 700 "$STATE"

setting() { grep -E "^$1=" "$ENV_FILE" 2>/dev/null | tail -1 | cut -d= -f2- | tr -d '\r' | sed -e 's/^"//' -e 's/"$//'; }
FALLBACK_CHAT=$(setting TELEGRAM_CHAT_ID)
SERVER_TOKEN=$(setting TELEGRAM_SERVER_BOT_TOKEN)
SERVER_CHAT=$(setting TELEGRAM_SERVER_CHAT_ID); SERVER_CHAT=${SERVER_CHAT:-$FALLBACK_CHAT}
SEC_TOKEN=$(setting TELEGRAM_SECURITY_BOT_TOKEN)
SEC_CHAT=$(setting TELEGRAM_SECURITY_CHAT_ID); SEC_CHAT=${SEC_CHAT:-$FALLBACK_CHAT}

esc() { sed -e 's/&/\&amp;/g' -e 's/</\&lt;/g' -e 's/>/\&gt;/g'; }
# send <token> <chat ids, comma separated> <html text>
send() {
  local token=$1 chats=$2 text=$3 id
  [ -n "$token" ] && [ -n "$chats" ] || return 0
  for id in ${chats//,/ }; do
    curl -s --max-time 15 -o /dev/null "https://api.telegram.org/bot${token}/sendMessage" \
      --data-urlencode "chat_id=${id}" --data-urlencode "text=${text}" \
      -d parse_mode=HTML -d disable_web_page_preview=true || true
  done
}
server_msg() { send "$SERVER_TOKEN" "$SERVER_CHAT" "$1"; }
sec_msg() { send "$SEC_TOKEN" "$SEC_CHAT" "$1"; }

now=$(date +%s)
NOW_TXT=$(TZ=Asia/Kolkata date '+%d %b, %I:%M %p')
mins() { echo $(( ($1 + 59) / 60 )); }

# problem <key> <is_bad 0|1> <alert text> <recovery text>
# Alerts after 2 bad checks in a row (one blip is ignored), repeats every hour
# while it lasts, and says when it is fixed.
problem() {
  local key=$1 bad=$2 text=$3 fixed=$4 f="$STATE/$1" since count last
  if [ "$bad" = 1 ]; then
    read -r since count last < "$f" 2>/dev/null || { since=$now; count=0; last=0; }
    count=$((count + 1))
    if [ "$count" -ge 2 ] && [ $((now - last)) -ge 3600 ]; then
      if [ "$last" = 0 ]; then server_msg "🔴 <b>${text}</b>
${NOW_TXT}"
      else server_msg "🔴 <b>Still: ${text}</b>
For $(mins $((now - since))) min now · ${NOW_TXT}"; fi
      last=$now
    fi
    echo "$since $count $last" > "$f"
  elif [ -f "$f" ]; then
    read -r since count last < "$f" 2>/dev/null || { since=$now; last=0; }
    [ "${last:-0}" != 0 ] && server_msg "🟢 <b>${fixed}</b>
Was down about $(mins $((now - since))) min · ${NOW_TXT}"
    rm -f "$f"
  fi
}

# --- Website and API -------------------------------------------------------
code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 20 "$SITE_URL" || echo 000)
problem site "$([ "$code" = 200 ] && echo 0 || echo 1)" "Website is not loading (HTTP ${code})" "Website is back up"
code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 20 "$API_URL" || echo 000)
problem api "$([ "$code" = 200 ] && echo 0 || echo 1)" "Booking system (API) not answering (HTTP ${code}) – bookings can't be made" "Booking system (API) is back"

# --- Services --------------------------------------------------------------
for s in $SERVICES; do
  state=$(systemctl is-active "$s" 2>/dev/null)
  problem "svc-$s" "$([ "$state" = active ] && echo 0 || echo 1)" "Service ${s} is ${state:-unknown}" "Service ${s} is running again"
done

# --- Backend crash-restarts (deploys don't count, only crashes) -----------
restarts=$(systemctl show -p NRestarts --value jawai-backend 2>/dev/null || echo 0)
prev=$(cat "$STATE/restarts" 2>/dev/null || echo "$restarts")
if [ "${restarts:-0}" -gt "${prev:-0}" ] 2>/dev/null; then
  why=$(journalctl -u jawai-backend --since "-10 min" --no-pager -o cat 2>/dev/null | grep -iE "error|exception|fatal" | tail -3 | cut -c1-200 | esc)
  server_msg "🟠 <b>Backend crashed and was restarted automatically</b> ($((restarts - prev))×)
${why:+Last errors:
<code>${why}</code>
}${NOW_TXT}"
fi
echo "${restarts:-0}" > "$STATE/restarts"

# --- Disk ------------------------------------------------------------------
disk=$(df --output=pcent / | tail -1 | tr -dc 0-9)
problem disk "$([ "${disk:-0}" -ge "$DISK_WARN" ] && echo 1 || echo 0)" "Server disk is ${disk}% full" "Disk space is OK again (${disk}%)"

# --- Server logins (security bot) -----------------------------------------
since_file="$STATE/ssh-since"
since=$(cat "$since_file" 2>/dev/null || date -d '-5 min' '+%Y-%m-%d %H:%M:%S')
date '+%Y-%m-%d %H:%M:%S' > "$since_file"
journalctl -u ssh --since "$since" --no-pager -o cat 2>/dev/null | grep -E '^Accepted ' | while read -r line; do
  user=$(echo "$line" | awk '{print $4}')
  ip=$(echo "$line" | awk '{print $6}')
  method=$(echo "$line" | awk '{print $2}')
  fp=$(echo "$line" | grep -oE 'SHA256:[A-Za-z0-9+/=]+' || true)
  known=""
  [ -n "$fp" ] && [ -f "$KNOWN_KEYS" ] && known=$(grep -F "$fp" "$KNOWN_KEYS" | head -1 | cut -d' ' -f2-)
  if [ -n "$known" ]; then
    echo "$now" >> "$STATE/ssh-known-logins"
  else
    sec_msg "🚨 <b>Server login with an UNKNOWN ${method}</b>
👤 ${user} from ${ip}
🔑 ${fp:-no key (password)}
🕐 ${NOW_TXT}

If this was not you or your developer: tell me straight away – the server password/keys must be changed."
  fi
done

# --- Once a day at 8 AM (India): backups, certificate, "all OK" ------------
hour=$(TZ=Asia/Kolkata date +%H)
today=$(TZ=Asia/Kolkata date +%F)
if { [ "$hour" = 08 ] && [ "$(cat "$STATE/daily" 2>/dev/null)" != "$today" ]; } || [ "${1:-}" = "--test" ]; then
  echo "$today" > "$STATE/daily"

  newest=$(ls -1t "$BACKUP_DIR"/db_*.sql.gz 2>/dev/null | head -1)
  if [ -z "$newest" ]; then backup_txt="❌ no database backup found"; backup_bad=1
  else
    age_h=$(( (now - $(stat -c %Y "$newest")) / 3600 ))
    size=$(du -h "$newest" | cut -f1)
    if [ "$age_h" -gt 26 ]; then backup_txt="❌ last backup is ${age_h} h old"; backup_bad=1
    else backup_txt="✅ backup ${age_h} h ago (${size})"; backup_bad=0; fi
  fi

  cert_end=$(echo | openssl s_client -servername www.jawaiunfiltered.com -connect www.jawaiunfiltered.com:443 2>/dev/null | openssl x509 -noout -enddate 2>/dev/null | cut -d= -f2)
  if [ -n "$cert_end" ]; then
    cert_days=$(( ($(date -d "$cert_end" +%s) - now) / 86400 ))
    if [ "$cert_days" -lt 14 ]; then cert_txt="⚠️ certificate expires in ${cert_days} days"; cert_bad=1; else cert_txt="✅ certificate valid ${cert_days} more days"; cert_bad=0; fi
  else cert_txt="⚠️ couldn't read the certificate"; cert_bad=1; fi

  mem=$(free | awk '/Mem:/ {printf "%d", ($2-$7)*100/$2}')
  up=$(uptime -p | sed 's/^up //')
  ms=$(curl -s -o /dev/null -w '%{time_total}' --max-time 20 "$SITE_URL" | awk '{printf "%d", $1*1000}')
  if [ "$backup_bad" = 1 ] || [ "$cert_bad" = 1 ]; then head="⚠️ <b>Server check: needs attention</b>"; else head="✅ <b>Server check: all good</b>"; fi
  server_msg "${head}
🌐 website answers in ${ms} ms
💾 disk ${disk}% · memory ${mem}% · up ${up}
🗄️ ${backup_txt}
🔒 ${cert_txt}
🔁 backend crash-restarts so far: ${restarts:-0}"

  # Security morning summary: logins in the last 24 h.
  cutoff=$((now - 86400))
  known_n=$(awk -v c="$cutoff" '$1 >= c' "$STATE/ssh-known-logins" 2>/dev/null | wc -l)
  awk -v c="$cutoff" '$1 >= c' "$STATE/ssh-known-logins" 2>/dev/null > "$STATE/ssh-known-logins.tmp"; mv -f "$STATE/ssh-known-logins.tmp" "$STATE/ssh-known-logins" 2>/dev/null
  failed_n=$(journalctl -u ssh --since "-24h" --no-pager -o cat 2>/dev/null | grep -cE '^(Failed|Invalid user)')
  sec_msg "🛡️ <b>Server security · last 24 h</b>
🔑 Logins with your known keys: ${known_n}
🚫 Failed / unknown login attempts blocked: ${failed_n}
(Bots try this all day on every server; they can't get in without a key.)"
fi
exit 0
