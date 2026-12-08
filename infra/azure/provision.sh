#!/usr/bin/env bash
# =============================================================================
# provision.sh — creates the Azure infrastructure for jawaiunfiltered.com
#
# What it builds (all in one resource group, Central India):
#   Resource group  -> a folder that holds every resource for this project
#   Virtual network -> your private network in Azure (10.10.0.0/16)
#   Subnet          -> the slice of that network the VM lives in
#   NSG             -> the firewall: SSH only from YOUR IP, HTTP/HTTPS from anywhere
#   Public IP       -> a static IPv4 address you point DNS at
#   NIC             -> the VM's network card, joining subnet + NSG + public IP
#   VM              -> Ubuntu 24.04 LTS, Standard_B2ats_v2 (2 vCPU, 1 GB RAM)
#
# Run it from your laptop or Azure Cloud Shell after `az login`.
# Every step is idempotent-ish: re-running skips things that already exist
# only where the az command itself does so, so read the output.
# =============================================================================
set -euo pipefail

# ---------- settings you can change -----------------------------------------
PROJECT="jawai"
ENV="prod"
LOCATION="${LOCATION:-centralindia}"
RG="rg-${PROJECT}-${ENV}"
VNET="vnet-${PROJECT}-${ENV}"
SUBNET="snet-web"
NSG="nsg-${PROJECT}-web"
PIP="pip-${PROJECT}-${ENV}"
NIC="nic-${PROJECT}-${ENV}"
VM="vm-${PROJECT}-${ENV}"
VM_SIZE="${VM_SIZE:-Standard_B2ats_v2}"
IMAGE="Canonical:ubuntu-24_04-lts:server:latest"
ADMIN_USER="azureuser"
SSH_KEY_PATH="${SSH_KEY_PATH:-$HOME/.ssh/id_ed25519.pub}"
OS_DISK_GB="${OS_DISK_GB:-30}"
OS_DISK_SKU="${OS_DISK_SKU:-StandardSSD_LRS}"
TAGS=("project=${PROJECT}" "env=${ENV}" "owner=aditya" "managed-by=az-cli")
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CLOUD_INIT="${SCRIPT_DIR}/cloud-init.yaml"
# -----------------------------------------------------------------------------

log() { printf '\n\033[1;36m==> %s\033[0m\n' "$*"; }

command -v az >/dev/null || { echo "Install the Azure CLI first: https://aka.ms/azcli"; exit 1; }
[[ -f "$SSH_KEY_PATH" ]] || { echo "No SSH public key at $SSH_KEY_PATH. Create one: ssh-keygen -t ed25519"; exit 1; }
[[ -f "$CLOUD_INIT" ]] || { echo "Missing $CLOUD_INIT"; exit 1; }

log "Using subscription:"
az account show --query "{name:name, id:id, user:user.name}" -o table

# Your current public IP, so only you can SSH in.
MY_IP="${MY_IP:-$(curl -fsS https://api.ipify.org)}"
log "SSH will be allowed only from ${MY_IP}/32"

log "1/7 Resource group ${RG} in ${LOCATION}"
az group create -n "$RG" -l "$LOCATION" --tags "${TAGS[@]}" -o none

log "2/7 Virtual network ${VNET} + subnet ${SUBNET}"
az network vnet create -g "$RG" -n "$VNET" -l "$LOCATION" \
  --address-prefixes 10.10.0.0/16 \
  --subnet-name "$SUBNET" --subnet-prefixes 10.10.1.0/24 \
  --tags "${TAGS[@]}" -o none

log "3/7 Network security group ${NSG} (the firewall)"
az network nsg create -g "$RG" -n "$NSG" -l "$LOCATION" --tags "${TAGS[@]}" -o none
# Lower priority number = evaluated first. Azure's default rules (65000+) deny
# all other inbound internet traffic, so we only add what we need.
az network nsg rule create -g "$RG" --nsg-name "$NSG" -n Allow-SSH-MyIP \
  --priority 100 --direction Inbound --access Allow --protocol Tcp \
  --source-address-prefixes "${MY_IP}/32" --destination-port-ranges 22 -o none
az network nsg rule create -g "$RG" --nsg-name "$NSG" -n Allow-HTTP-HTTPS \
  --priority 110 --direction Inbound --access Allow --protocol Tcp \
  --source-address-prefixes Internet --destination-port-ranges 80 443 -o none
az network vnet subnet update -g "$RG" --vnet-name "$VNET" -n "$SUBNET" \
  --network-security-group "$NSG" -o none

log "4/7 Static public IP ${PIP}"
az network public-ip create -g "$RG" -n "$PIP" -l "$LOCATION" \
  --sku Standard --allocation-method Static --version IPv4 \
  --tags "${TAGS[@]}" -o none

log "5/7 Network interface ${NIC}"
az network nic create -g "$RG" -n "$NIC" -l "$LOCATION" \
  --vnet-name "$VNET" --subnet "$SUBNET" --public-ip-address "$PIP" \
  --tags "${TAGS[@]}" -o none

log "6/7 Virtual machine ${VM} (${VM_SIZE}) — cloud-init installs the stack on first boot"
az vm create -g "$RG" -n "$VM" -l "$LOCATION" \
  --size "$VM_SIZE" --image "$IMAGE" \
  --nics "$NIC" \
  --admin-username "$ADMIN_USER" --ssh-key-values "$SSH_KEY_PATH" \
  --authentication-type ssh \
  --os-disk-size-gb "$OS_DISK_GB" --storage-sku "$OS_DISK_SKU" \
  --os-disk-name "osdisk-${PROJECT}-${ENV}" \
  --custom-data "$CLOUD_INIT" \
  --tags "${TAGS[@]}" -o none

log "7/7 Boot diagnostics (serial console + screenshots, uses managed storage)"
az vm boot-diagnostics enable -g "$RG" -n "$VM" -o none

IP=$(az network public-ip show -g "$RG" -n "$PIP" --query ipAddress -o tsv)

cat <<EOF

=====================================================================
 Done. Public IP: ${IP}

 Next:
  1. Wait ~5 minutes for cloud-init, then:
       ssh ${ADMIN_USER}@${IP}
       sudo cloud-init status --wait     # should say: status: done
  2. Copy infra/server to the VM and run the bootstrap:
       scp -r infra/server ${ADMIN_USER}@${IP}:/tmp/
       ssh ${ADMIN_USER}@${IP} 'sudo bash /tmp/server/scripts/bootstrap-app.sh'
  3. Create DNS A records -> ${IP}
       jawaiunfiltered.com, www, api, assets
  4. After DNS resolves:  sudo bash /tmp/server/scripts/setup-tls.sh you@email.com
  5. Let GitHub Actions reach SSH (its runner IPs change), then push to main:
       az network nsg rule create -g ${RG} --nsg-name ${NSG} -n Allow-SSH-Deploy \\
         --priority 120 --direction Inbound --access Allow --protocol Tcp \\
         --source-address-prefixes Internet --destination-port-ranges 22
  6. Set a budget alert in Cost Management if you have not already.

 Your IP changed and SSH stopped working? Update the rule:
   az network nsg rule update -g ${RG} --nsg-name ${NSG} -n Allow-SSH-MyIP \\
     --source-address-prefixes \$(curl -fsS https://api.ipify.org)/32
=====================================================================
EOF
