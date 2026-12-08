#!/usr/bin/env bash
# =============================================================================
# setup-tls.sh — free HTTPS certificates from Let's Encrypt via Certbot.
#   sudo bash setup-tls.sh you@example.com
# Run ONLY after all four DNS names point at this VM, or validation fails.
# Certbot edits the Nginx file to add 443 blocks + HTTP->HTTPS redirects, and
# installs a systemd timer that renews certificates automatically.
# =============================================================================
set -euo pipefail
[[ $EUID -eq 0 ]] || { echo "Run with sudo"; exit 1; }
EMAIL="${1:?usage: setup-tls.sh you@example.com}"
DOMAINS=(jawaiunfiltered.com www.jawaiunfiltered.com api.jawaiunfiltered.com assets.jawaiunfiltered.com)

MYIP=$(curl -fsS https://api.ipify.org)
for d in "${DOMAINS[@]}"; do
  got=$(getent ahostsv4 "$d" | awk 'NR==1{print $1}')
  if [[ "$got" != "$MYIP" ]]; then
    echo "DNS not ready: $d -> '${got:-nothing}', expected $MYIP. Fix DNS and retry."; exit 1
  fi
done

ARGS=(); for d in "${DOMAINS[@]}"; do ARGS+=(-d "$d"); done
certbot --nginx --non-interactive --agree-tos -m "$EMAIL" --redirect "${ARGS[@]}"

systemctl list-timers | grep -q certbot && echo "Auto-renew timer is active."
certbot renew --dry-run
