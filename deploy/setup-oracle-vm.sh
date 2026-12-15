#!/usr/bin/env bash
# Prepara una VM Ubuntu 24.04 en Oracle Cloud Free (ARM64 Ampere o x86_64):
# instala Docker Engine + Compose v2 y abre puertos 80/443 en iptables (bloqueados por defecto en OCI).
set -euo pipefail

echo "1/3 Instalando Docker Engine y Docker Compose v2..."
sudo apt-get update
sudo apt-get install -y ca-certificates curl gnupg git

sudo install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
sudo chmod a+r /etc/apt/keyrings/docker.gpg

echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu \
  $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | \
  sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo usermod -aG docker "$USER"

echo "2/3 Abriendo puertos 80 y 443 en iptables de Oracle Ubuntu..."
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 80 -j ACCEPT
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 443 -j ACCEPT
sudo apt-get install -y netfilter-persistent
sudo netfilter-persistent save

echo "3/3 Listo. Cierra y vuelve a abrir SSH (o ejecuta 'newgrp docker') para usar Docker sin sudo."
