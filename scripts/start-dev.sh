#!/bin/bash
# Démarre le serveur de dev Next.js (si absent) et attend qu'il soit prêt.
# Utilisation : bash /home/z/my-project/scripts/start-dev.sh
set -u

cd /home/z/my-project

# 1. PostgreSQL embarque (au cas où)
node .zscripts/pgtool/ensure-pg.cjs 2>/dev/null || true

# 2. Serveur dev si le port 3000 ne répond pas
if ! curl -s -o /dev/null --max-time 3 http://localhost:3000/ ; then
  echo "[start-dev] démarrage du serveur..."
  rm -rf .next
  setsid nohup bun run dev > /dev/null 2>&1 < /dev/null &
  disown
fi

# 3. Attente de disponibilité
for i in $(seq 1 60); do
  if curl -s -o /dev/null --max-time 3 http://localhost:3000/ ; then
    echo "[start-dev] serveur prêt (tentative $i)"
    exit 0
  fi
  sleep 2
done
echo "[start-dev] ERREUR : serveur indisponible après 120s"
exit 1
