#!/usr/bin/env bash
# Jawai Unfiltered: rebuild the pre-rendered website when the safaris / stays
# change, publish it, and tell search engines which pages changed (IndexNow).
#
# Why: the pages Google reads are built ahead of time with the safari data baked
# in. Without this, an admin edit (description, photo, price, discount) only
# reached Google at the next deploy.
#
# Runs as the jawai user (same owner as the site files):
#   /etc/cron.d/jawai-rebuild:  */5 * * * * jawai /usr/local/bin/jawai-rebuild-site
#     -> rebuilds only if /api/safaris, /api/hotels, /api/sightings, /api/reviews (approved) or /api/gallery changed,
#        or a new month started (month-aware page text), or the site themes changed
#        (/api/site/themes: Admin > Site themes, including a scheduled theme starting or ending)
#   jawai-rebuild-site --force   (used by deploys: always rebuild and publish)
#
# (Paths can be overridden with environment variables, for testing.)
# Safety: one build at a time (lock), and nothing is published if the build
# fails or could not load the safaris (it would bake in an empty list).
# Telegram: a short note on the server bot after each rebuild or failure.
set -uo pipefail

REPO=${REPO:-/srv/jawai/app/safari-hotel}
WEB=${WEB:-/var/www/jawai/frontend}
STATE=${STATE:-/var/lib/jawai-site}
API=${API:-http://127.0.0.1:4000/api}
SITE=https://www.jawaiunfiltered.com
INDEXNOW_ENDPOINT=${INDEXNOW_ENDPOINT:-https://api.indexnow.org/indexnow}
ENV_FILE=${ENV_FILE:-/etc/jawai/backend.env}
MIN_PAGES=30
FORCE=0
[ "${1:-}" = "--force" ] && FORCE=1

mkdir -p "$STATE"
exec 9>"$STATE/build.lock"
if ! flock -n 9; then
  # another build is running; the cron run simply tries again in 5 minutes
  [ "$FORCE" = 1 ] && { echo "waiting for the running build..."; flock 9; } || exit 0
fi

setting() { grep -E "^$1=" "$ENV_FILE" 2>/dev/null | tail -1 | cut -d= -f2- | tr -d '\r' | sed -e 's/^"//' -e 's/"$//'; }
server_msg() {
  local token chat id
  token=$(setting TELEGRAM_SERVER_BOT_TOKEN)
  chat=$(setting TELEGRAM_SERVER_CHAT_ID); chat=${chat:-$(setting TELEGRAM_CHAT_ID)}
  [ -n "$token" ] && [ -n "$chat" ] || return 0
  for id in ${chat//,/ }; do
    curl -s --max-time 15 -o /dev/null "https://api.telegram.org/bot${token}/sendMessage" \
      --data-urlencode "chat_id=${id}" --data-urlencode "text=$1" \
      -d parse_mode=HTML -d disable_web_page_preview=true || true
  done
}
fail() {
  echo "FAILED: $1" >&2
  server_msg "⚠️ <b>Website rebuild failed</b>
$1
The live site is unchanged. Log: $STATE/last-build.log"
  exit 1
}

# 1. Did the listings change? (local API, not through Cloudflare)
listings=$(curl -fsS --max-time 20 "$API/safaris" && curl -fsS --max-time 20 "$API/hotels" && curl -fsS --max-time 20 "$API/sightings" && curl -fsS --max-time 20 "$API/reviews" && curl -fsS --max-time 20 "$API/gallery") || {
  # backend down: the watchdog reports that; a forced deploy build still needs the data
  [ "$FORCE" = 1 ] && fail "Could not read safaris/stays/sightings/reviews/gallery from the backend." || exit 0
}
# The month (India time) is part of the fingerprint: pages show month-aware
# text ("Jawai this month", safari timings), so the first run of a new month
# rebuilds the whole site even if no listing changed.
month=$(TZ=Asia/Kolkata date +%Y-%m)
# The themes live on each page today (Admin > Site themes), without the date
# (that changes every day; the themes only when one starts, ends or is edited).
# Optional: a backend without the endpoint, or a failed call, must not stop
# the rebuilds.
theme=$(curl -fsS --max-time 10 "$API/site/themes" 2>/dev/null | sed -E 's/"date":"[0-9-]+",?//' || echo "-")
hash=$(printf "%s|%s|%s" "$month" "$theme" "$listings" | sha256sum | cut -d' ' -f1)
if [ "$FORCE" = 0 ] && [ "$hash" = "$(cat "$STATE/listings.sha" 2>/dev/null)" ]; then
  exit 0
fi
reason=$([ "$FORCE" = 1 ] && echo "deploy" || echo "content changed in admin")

# 2. Build
cd "$REPO/frontend" || fail "Missing $REPO/frontend"
rm -f .page-state.next.json .changed-pages.txt
# PAGE_STATE: fingerprints of the live pages, so unchanged pages keep their
# sitemap date and are not sent to IndexNow again.
if ! SITEMAP_API="$API" PAGE_STATE="$STATE/pages.json" npm run build >"$STATE/last-build.log" 2>&1; then
  fail "The build stopped with an error."
fi
grep -q "could not load" "$STATE/last-build.log" && fail "The build could not load the safaris/stays/sightings/reviews/gallery, so it was not published."
pages=$(find dist -name index.html | wc -l)
[ "$pages" -ge "$MIN_PAGES" ] || fail "Only $pages pages were built (expected $MIN_PAGES or more)."

# 3. Which pages changed: their content (not just the JS file names, which
#    change on every build). The build writes the list to .changed-pages.txt.
changed=()
if [ -f .changed-pages.txt ]; then
  while IFS= read -r path; do
    [ -n "$path" ] && changed+=("$SITE$path")
  done < .changed-pages.txt
else
  # older build script: fall back to comparing the files with the live site
  while IFS= read -r f; do
    rel=${f#dist/}
    if ! cmp -s "$f" "$WEB/$rel"; then
      path=/${rel%index.html}
      [ "$path" = "/" ] || path=${path%/}
      changed+=("$SITE$path")
    fi
  done < <(find dist -name index.html | sort)
fi

# 4. Publish
rsync -a --delete dist/ "$WEB/" || fail "Copying the new pages to the website folder failed."
printf "%s" "$hash" > "$STATE/listings.sha"
# the live site now matches these fingerprints
[ -f .page-state.next.json ] && mv -f .page-state.next.json "$STATE/pages.json"
date -Is > "$STATE/last-publish"

# 5. Tell search engines (Bing, Yandex, Naver, Seznam...; ChatGPT search uses Bing)
indexnow="no pages changed"
key=$(cat dist/indexnow-key.txt 2>/dev/null || true)  # from the new build
if [ "${#changed[@]}" -gt 0 ] && [ -n "$key" ]; then
  urls=$(printf '"%s",' "${changed[@]}"); urls="[${urls%,}]"
  code=$(curl -s --max-time 20 -o /dev/null -w '%{http_code}' -X POST "$INDEXNOW_ENDPOINT" \
    -H 'Content-Type: application/json; charset=utf-8' \
    -d "{\"host\":\"www.jawaiunfiltered.com\",\"key\":\"$key\",\"keyLocation\":\"$SITE/indexnow-key.txt\",\"urlList\":$urls}") || code=000
  case "$code" in
    200|202) indexnow="sent ${#changed[@]} pages" ;;
    *) indexnow="not accepted (HTTP $code)" ;;
  esac
fi
echo "$(date -Is) published ($reason): $pages pages built, ${#changed[@]} changed, IndexNow: $indexnow" | tee -a "$STATE/publish.log"

# Deploys log to the deploy log themselves; tell Telegram about admin-edit rebuilds
if [ "$FORCE" = 0 ]; then
  list=$(printf '%s\n' "${changed[@]}" | head -8 | sed "s#^$SITE##" | sed 's/^/• /')
  server_msg "🔄 <b>Website updated</b> ($reason)
${#changed[@]} page(s) refreshed for Google:
$list
IndexNow: $indexnow"
fi
