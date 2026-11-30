#!/bin/bash
# ============================================
# Webgiverse Drop — push vers GitHub
# Usage: bash push-to-github.sh <URL_DU_REPO>
# Exemple: bash push-to-github.sh https://github.com/Clementkouton/webgiverse-drop.git
# ============================================
set -e
REPO_URL="${1:-https://github.com/Clementkouton/webgiverse-drop.git}"

if [ ! -d .git ]; then
  git init -b main
  git remote add origin "$REPO_URL"
else
  git remote set-url origin "$REPO_URL" 2>/dev/null || git remote add origin "$REPO_URL"
fi

git add -A
echo "Fichiers prêts à être commités :"
git status --short | head -30
git commit -m "feat: Webgiverse Drop — plateforme SaaS complète

- Landing SaaS (hero + testeur rapide, bento grid, tarifs Chariow, FAQ, footer 4 colonnes)
- Auth JWT réelle (bcryptjs + jose, cookies httpOnly, middleware /dashboard)
- Module vidéo : détection 7 plateformes, MP4 4K/1080/720/480, MP3 128/320, M4A, miniatures (yt-dlp + ffmpeg, sans Docker)
- Module image : les 13 outils iLoveIMG (sharp serveur + canvas client), traitement par lot ZIP
- Dashboard Bento : KPIs, dropzone universelle, kanban batch, historique PostgreSQL/Neon
- Paramètres & clé de licence Chariow + webhook HMAC
- Palette unie sans dégradés, dark mode, Tabler Icons" || echo "(rien de nouveau à committer)"

git push -u origin main
echo "Poussé vers $REPO_URL ✓"
