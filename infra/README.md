# Azure deployment — jawaiunfiltered.com

One Ubuntu VM in Azure Central India runs everything:

```
             DNS: jawaiunfiltered.com, www, api, assets  ->  static public IP
                                   |
                     NSG (22 from your IP, 80/443 from Internet)
                                   |
   +--------------------- vm-jawai-prod (B2ats_v2) ----------------------+
   |  Nginx :80/:443                                                     |
   |    jawaiunfiltered.com, www  -> /var/www/jawai/frontend  (React)    |
   |    api.                      -> 127.0.0.1:4000  (Node, systemd)     |
   |    assets.                   -> /srv/jawai/public_html/uploads      |
   |  MySQL 8 on 127.0.0.1:3306   (db: jawai, user: jawai_app)           |
   |  cron 02:30 -> /srv/jawai/backups                                   |
   +---------------------------------------------------------------------+
```

## Files

| File | Runs where | Purpose |
|---|---|---|
| `infra/azure/provision.sh` | your laptop / Cloud Shell | Creates resource group, VNet, NSG, public IP, NIC, VM |
| `infra/azure/cloud-init.yaml` | VM, first boot | Swap, Nginx, MySQL, Node 22, Certbot, fail2ban, app user |
| `infra/server/scripts/bootstrap-app.sh` | VM, once | DB + user, env file, Nginx site, systemd unit, backups, deploy key |
| `infra/server/scripts/setup-tls.sh` | VM, after DNS | Let's Encrypt HTTPS for all 4 names |
| `infra/server/scripts/backup.sh` | VM, nightly cron | mysqldump + weekly uploads tarball, 14-day retention |
| `infra/server/nginx/jawaiunfiltered.conf` | VM | 3 server blocks |
| `infra/server/systemd/jawai-backend.service` | VM | Runs `node src/server.js` as `jawai` |
| `.github/workflows/deploy-azure.yml` | GitHub Actions | Build React, rsync both apps, restart, health check |

## Order of operations

```bash
az login
bash infra/azure/provision.sh                          # ~3 min, prints the IP
ssh azureuser@IP 'sudo cloud-init status --wait'
scp -r infra/server azureuser@IP:/tmp/
ssh azureuser@IP 'sudo bash /tmp/server/scripts/bootstrap-app.sh'
# add GitHub secrets it prints; add DNS A records; import DB + uploads
ssh azureuser@IP 'sudo bash /tmp/server/scripts/setup-tls.sh you@example.com'
# allow GitHub's runners to SSH (rule Allow-SSH-Deploy, see provision.sh output)
# push to main -> deployed
```

Tear everything down (stops all billing): `az group delete -n rg-jawai-prod --yes`
