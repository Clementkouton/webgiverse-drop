<div align="center">

<img src="public/logo.png" alt="Webgiverse Drop" width="360" />

**Plateforme SaaS tout-en-un propulsée par l'agence [Webgiverse](https://webgiverse.com)**

Extracteur de vidéos / audios multi-réseaux sociaux + Suite complète d'édition d'images (13 outils)

</div>

---

## Présentation

Webgiverse Drop fusionne deux moteurs dans un seul espace SaaS :

1. **Téléchargeur vidéo & audio** — YouTube, TikTok (sans filigrane), Instagram, Facebook, X/Twitter, Pinterest, Reddit.
   MP4 multi-qualités (4K / 1080p / 720p / 480p avec fusion des flux vidéo + audio), MP3 128/320 kbps, M4A et miniature JPG HD.
2. **Suite Édition d'Images** — les 13 outils type iLoveIMG avec traitement par lot (Batch) et prévisualisation avant / après :
   Compresser, Redimensionner, Recadrer, Convertir en JPG, Convertir depuis JPG (+ Créateur de GIF animé), Éditeur de photos,
   Améliorer (Upscaler x2/x4), Supprimer l'arrière-plan, Filigrane (texte/logo, grille 3x3), Générateur de Mèmes,
   Faire pivoter (filtre intelligent paysage/portrait), HTML en IMAGE, Flouter visage / zone sensible.

## Stack technique

| Couche | Technologie |
| --- | --- |
| Framework | **Next.js 16 (App Router)** + TypeScript strict — prêt **Vercel** |
| UI | Tailwind CSS 4 + shadcn/ui + **Tabler Icons** (`@tabler/icons-react`) + framer-motion |
| Thème | next-themes (mode clair `#F8FAFC` / sombre `#090D16`, toggle) — **aucun dégradé**, aplats francs |
| Base de données | **PostgreSQL / Neon** via **Prisma** (pooling `DATABASE_URL` + direct `DIRECT_URL`, retry transitoire `withDbRetry`) |
| Auth | bcryptjs + JWT HS256 (**jose**) en cookies httpOnly + `src/proxy.ts` (protection `/dashboard`) |
| Vidéo | **Worker Render dédié** (`worker/`, yt-dlp + ffmpeg) — Vercel n'exécute aucun binaire, livraison **CDN direct** |
| Cache & anti-abus | **Upstash Redis** (`@upstash/redis` + `@upstash/ratelimit`) — cache analyses 1 h, 10 req/min/IP, fallback mémoire |
| Images | **100 % navigateur** : html5-canvas, `browser-image-compression`, `@imgly/background-removal` (WASM/ONNX), `react-easy-crop`, `gifenc`, `jszip`, `html2canvas` |
| IA | **Groq** (`llama-3.3-70b-versatile`, `whisper-large-v3`) + bascule **Cloudflare Workers AI** |
| Monétisation | Clés de licence + webhooks **Chariow** |

## Démarrage rapide

```bash
git clone https://github.com/Clementkouton/webgiverse-drop.git
cd webgiverse-drop
npm install          # exécute automatiquement `prisma generate` (script postinstall)
cp .env.example .env # puis renseignez vos valeurs (voir ci-dessous)
npm run db:push      # synchronise le schéma Prisma avec votre base
npm run dev          # http://localhost:3001
```

### Variables d'environnement (`.env`)

```bash
# Neon PostgreSQL — deux chaînes fournies par le dashboard Neon :
DATABASE_URL="postgresql://USER:PASSWORD@ep-xxxx-pooler.REGION.aws.neon.tech/webgiverse?sslmode=require&pgbouncer=true&connection_limit=10&connect_timeout=15"
DIRECT_URL="postgresql://USER:PASSWORD@ep-xxxx.REGION.aws.neon.tech/webgiverse?sslmode=require"

# Secret de signature JWT (openssl rand -base64 64) — OBLIGATOIRE en production
JWT_SECRET="..."

# URL publique (emails, callbacks OAuth, métadonnées Open Graph)
NEXT_PUBLIC_APP_URL="https://votre-domaine.com"

# OAuth Google (URI de redirection : {APP_URL}/api/auth/google/callback)
GOOGLE_CLIENT_ID=""
GOOGLE_CLIENT_SECRET=""

# OAuth GitHub (Callback URL : {APP_URL}/api/auth/github/callback)
GITHUB_CLIENT_ID=""
GITHUB_CLIENT_SECRET=""

# Intelligence artificielle — Groq en premier, Cloudflare Workers AI en secours
GROQ_API_KEY=""               # https://console.groq.com/keys
CLOUDFLARE_ACCOUNT_ID=""
CLOUDFLARE_API_TOKEN=""

# Emails transactionnels Resend (bienvenue, réinitialisation, licence)
RESEND_API_KEY=""
EMAIL_FROM="Webgiverse Drop <noreply@votre-domaine.com>"

# Chariow (monétisation) — optionnel en développement
CHARIOW_APP_KEY=""            # clé d'application du webhook (x-chariow-app-key)
CHARIOW_API_KEY=""            # active la vérification temps réel des licences
CHARIOW_WEBHOOK_SECRET=""     # signature HMAC des webhooks (alternative à APP_KEY)

# Worker vidéo Render — OBLIGATOIRE pour le téléchargeur vidéo (voir worker/README.md)
VIDEO_WORKER_URL="https://webgiverse-worker.onrender.com"
WORKER_API_KEY=""             # secret partagé (header x-worker-key), openssl rand -hex 32

# Upstash Redis — cache & rate limiting (fallback mémoire locale si absent)
UPSTASH_REDIS_REST_URL=""
UPSTASH_REDIS_REST_TOKEN=""

# Capture d'URL externe (outil HTML en IMAGE, mode « URL », optionnel)
SCREENSHOT_API_TEMPLATE=""    # ex. https://image.thum.io/get/width/{width}/{url}
SCREENSHOT_API_KEY=""
```

## Fonctionnalités SaaS avancées

- **OAuth Google & GitHub** : flux OAuth 2.0 complets (`/api/auth/google`, `/api/auth/github` + callbacks) avec `state`
  CSRF en cookie httpOnly, upsert utilisateur dans Neon, session JWT existante conservée et email de bienvenue.
- **Mot de passe oublié** : `/forgot-password` et `/reset-password` (design split-screen identique à `/login`) ; jeton
  `crypto.randomBytes(32)` valable 1 heure stocké sur l'utilisateur, hachage bcryptjs, jeton invalidé après usage.
- **Emails transactionnels Resend** (`src/lib/mail.ts`) : bienvenue à l'inscription (formulaire **et** OAuth), lien de
  réinitialisation, confirmation de licence avec la clé. Sans `RESEND_API_KEY`, les emails sont journalisés en console
  (mode dev) et le parcours utilisateur n'est jamais bloqué.
- **IA à double moteur** (`src/lib/ai.ts`) : Groq `llama-3.3-70b-versatile` en premier choix, **bascule automatique**
  vers Cloudflare Workers AI `@cf/meta/llama-3.1-8b-instruct` en cas d'erreur ou de quota. Bouton « Générer Titre,
  Description & Hashtags IA » sur chaque vidéo analysée (réponse en JSON, copie en un clic) et transcription Whisper
  (`whisper-large-v3` → secours `@cf/openai/whisper`) en `.txt` ou `.srt` — l'audio est extrait par le Worker
  Render (MP3 mono 64 kbps < 20 Mo) puis transmis à Whisper : le client n'envoie jamais de fichier (anti-413).
- **Quotas SaaS** (`src/lib/quotas.ts`) : plan Gratuit limité à **5 téléchargements vidéo** et **10 traitements
  d'images** par jour, compteurs sur l'utilisateur réinitialisés automatiquement 24 h après `lastUsageReset` ; plans
  PRO / AGENCY illimités, 4K débloquée (le Gratuit est plafonné à 720p côté serveur).
- **Licences Chariow** : webhook `/api/webhooks/chariow` authentifié par `x-chariow-app-key` (ou signature HMAC),
  activation du plan, enregistrement de la clé et email de confirmation ; activation manuelle via
  `/api/license/activate` (section Paramètres) avec contrôle d'unicité de la clé.
- **Sécurité** (`src/lib/security.ts`) : anti-SSRF sur toutes les URLs soumises au serveur (localhost, `.local`,
  plages privées 127/10/172.16-31/192.168/169.254, IPv6 locaux, ports non standard, DNS rebinding) ; purge des
  fichiers temporaires de plus de 10 minutes dans `os.tmpdir()/webgiverse-drop`.
- **Export ZIP** : bouton « Tout télécharger en ZIP » (jszip, côté client) sur tous les outils par lot.
- **Panneau d'administration** (`/dashboard/admin`, rôle `ADMIN` vérifié côté serveur) : utilisateurs totaux,
  répartition FREE/PRO/AGENCY, vidéos/audio/images traités, derniers inscrits avec changement de plan en un clic,
  bouton « Mettre à jour yt-dlp » (`/api/admin/update-ytdlp`, proxy sécurisé vers le Worker Render).

> Après mise à jour du schéma : `npx prisma db push && npx prisma generate`.

## Architecture production (4 piliers)

### PILIER 1 — 13 outils d'images 100 % navigateur
Aucun fichier image ne transite par Vercel : compression (`browser-image-compression`), redimensionnement,
recadrage (`react-easy-crop`), rotation/miroir, filigrane (grille 3x3), upscale x2/x4 (`imageSmoothingQuality
= "high"` + convolution de netteté), flou visage/zone, détourage IA (`@imgly/background-removal` en WASM/ONNX
local), conversions JPG/PNG/GIF, mèmes, éditeur photo, GIF animé (`gifenc`), HTML en IMAGE (`html2canvas` +
API screenshot externe sécurisée `validateSafeExternalUrl`). Après téléchargement, une requête JSON légère
(`POST /api/history-log`) journalise l'action dans Neon et décompte le quota — zéro payload lourd (fini les
erreurs 413). Bouton « Tout télécharger en ZIP » (`jszip`) sur tous les traitements par lot.

### PILIER 2 — Vidéo déléguée au Worker Render
Vercel n'exécute jamais yt-dlp ni ffmpeg :
- `/api/video/info` : anti-SSRF → quota → **cache Redis 1 h** → `POST ${VIDEO_WORKER_URL}/info` (header `x-worker-key`)
  → résultat mis en cache sans re-solliciter Render.
- `/api/video/download` : le Worker résout le **lien CDN direct** (`downloadUrl`) — le navigateur de l'utilisateur
  télécharge depuis la source (YouTube, TikTok, Instagram, X), zéro bande passante Vercel/Render. Les flux DASH
  (YouTube 1080p/4K) sont fusionnés côté Worker et servis 30 min via un token expirant.
- `/api/ai/transcribe` : reçoit **uniquement l'URL** (fini les 4,5 Mo → 413) ; le Worker extrait un MP3 mono
  64 kbps (< 20 Mo) transmis directement à Groq `whisper-large-v3` avec bascule Cloudflare `@cf/openai/whisper`.
- Déploiement du Worker : dossier `worker/` (Express + yt-dlp + ffmpeg) — instructions complètes dans `worker/README.md`.

### PILIER 3 — Cache & rate limiting Upstash Redis
`src/lib/redis.ts` : **10 requêtes/minute/IP** sur `/api/video/*` et `/api/ai/*` (429 + message français),
cache des analyses 60 min, fenêtre glissante Upstash avec **fallback mémoire** (Map) si les variables ne sont
pas encore renseignées en local.

### PILIER 4 — Neon robuste & build Vercel allégé
`src/lib/prisma.ts` : `connection_limit` + `pool_timeout` + `pgbouncer=true` injectés automatiquement, retry
exponentiel sur les erreurs transitoires Neon (`P1001`, `P1017`, `P2024`, cold start) via `withDbRetry()`.
Paquets retirés du bundle Vercel : ~~sharp~~, ~~yt-dlp-wrap~~, ~~ffmpeg-static~~ (build plus rapide et léger).

## Déploiement **sans Docker**

### Vercel (recommandé, application web)

```bash
# 1. Poussez le dépôt sur GitHub, puis :
# Vercel → New Project → Import → Framework preset « Next.js » (aucun réglage requis)
# 2. Variables d'environnement (Project Settings → Environment Variables) :
#    toutes les variables de .env.example (DATABASE_URL, DIRECT_URL, JWT_SECRET, VIDEO_WORKER_URL,
#    WORKER_API_KEY, UPSTASH_REDIS_REST_URL/TOKEN, GROQ_API_KEY, ...)
# 3. Deploy
```

### Worker vidéo (Render — obligatoire pour les vidéos)

Render → **New Web Service** → racine `worker/` → Build `npm install` → Start `npm start`.
Variables : `WORKER_API_KEY` (même valeur que Vercel) et `WORKER_PUBLIC_URL`. Guide complet : `worker/README.md`.

### Autres hébergeurs (Render/Railway monolithe, VPS + PM2)

```bash
npm install && npm run build
npm start            # next start (plus de sortie standalone)
# PM2 : pm2 start "npm start" --name webgiverse-drop
```

**Neon** : créez la base sur [neon.tech](https://neon.tech), copiez les deux chaînes (poolée + directe) dans `.env`, puis `npm run db:push`.

**Upstash** : créez une base Redis [upstash.com](https://upstash.com) (plan gratuit), copiez `UPSTASH_REDIS_REST_URL` et
`UPSTASH_REDIS_REST_TOKEN` — sans elles, le cache mémoire local prend le relais (mono-instance uniquement).

## Dépannage (FAQ développeur)

**« JWT_SECRET manquant ou trop court (min. 16 caractères) » sur /register ou /login (HTTP 500)**
Votre fichier `.env` local n'a pas de ligne `JWT_SECRET`. En développement le serveur utilise désormais une clé de secours (avec un avertissement dans la console), mais ajoutez la vôtre dès que possible :

```bash
# Windows (PowerShell, Node installé) :
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

Puis collez le résultat dans `.env` :

```env
JWT_SECRET="la_chaine_hexadecimal_generee"
```

Redémarrez `npm run dev` après toute modification du `.env`.

**Avertissements d'hydratation avec `bis_skin_checked="1"` ou `__processed_...`**
Ces attributs sont injectés dans le DOM par une extension de navigateur (l'extension Bing / Microsoft Rewards d'Edge, par exemple) *avant* que React ne s'exécute — ce n'est pas un bug de l'application. Testez en navigation privée (Ctrl+Shift+N) ou désactivez l'extension : les avertissements disparaissent.

**« The middleware file convention is deprecated »**
Corrigé : le projet utilise maintenant `src/proxy.ts` (convention Next.js 16).

**« Image with src "/logo-dark.png" has either width or height modified »**
Corrigé : dimensions explicites en `style` sur tous les logos.

**« Slow filesystem detected » sous Windows**
Simple avertissement de performance (antivirus / disque lent). Pour un build plus rapide, excluez le dossier du projet de Windows Defender ou placez-le sur un SSD.

**« spawn ...\bin\yt-dlp ENOENT » (Worker vidéo uniquement)**
Le Worker Render (dossier `worker/`) télécharge son binaire automatiquement depuis GitHub au premier appel
(`worker/bin/yt-dlp`). Sur Windows en développement local du worker, le binaire est nommé `yt-dlp.exe`
(extension obligatoire pour être exécutable). En cas de blocage réseau (pare-feu, proxy d'entreprise),
téléchargez manuellement [yt-dlp.exe](https://github.com/yt-dlp/yt-dlp/releases/latest) et placez-le dans
`worker/bin/` ou pointez `YTDLP_PATH` dessus. L'application Vercel, elle, n'exécute jamais yt-dlp.

**Prisma `P1017 — Server has closed the connection` (Neon, Windows 10054)**
Erreur réseau transitoire : Neon suspend les projets inactifs ; la première connexion réveille la base et Windows peut couper le socket (code 10054). La requête suivante réussit — c'était le cas dans le log d'origine (500 puis 200 juste après). Pour plus de tolérance, ajoutez `connect_timeout=15` à la chaîne poolée :

```env
DATABASE_URL="postgresql://...@ep-xxxx-pooler.../webgiverse?sslmode=require&pgbouncer=true&connection_limit=10&connect_timeout=15"
```

**Warnings npm `allow-scripts ... not yet covered`**
Sécurité npm 11 : les scripts d'installation des paquets natifs sont bloqués jusqu'à approbation.
Depuis la migration Vercel (sharp / ffmpeg-static / yt-dlp-wrap retirés), les seuls indispensables sont
`prisma`, `@prisma/client` et `@prisma/engines` :

```bash
npm approve-scripts prisma @prisma/client @prisma/engines
```

Les autres (`@swc/core`, `@parcel/watcher`, `es5-ext`, `unrs-resolver`) sont optionnels en dev Turbopack — ignorable sans effet.

**Un ancien avertissement corrigé s'affiche encore après mise à jour du code**
Cache Turbopack obsolète : supprimez le dossier `.next` puis relancez `npm run dev` :

```powershell
Remove-Item -Recurse -Force .next
npm run dev
```

## Intégration Chariow

1. Créez vos produits PRO et AGENCY dans votre boutique Chariow.
2. Dans les deux boutons de la section Tarifs, pointez `NEXT_PUBLIC_CHARIOW_STORE_URL` vers votre boutique.
3. Configurez un webhook Chariow vers `https://votre-domaine.com/api/webhooks/chariow`
   (événements `payment.completed` / `license.issued` / `order.paid`). Authentification :
   définissez `CHARIOW_APP_KEY` dans le .env et configurez Chariow pour envoyer l'en-tête
   `x-chariow-app-key` avec cette valeur (ou utilisez la signature `CHARIOW_WEBHOOK_SECRET`) :
   le plan est activé, la clé enregistrée et un email de confirmation envoyé automatiquement.
4. Les clients peuvent aussi coller leur clé dans **Paramètres → Clé de licence** :
   si `CHARIOW_API_KEY` est défini, la clé est vérifiée en temps réel auprès de l'API Chariow
   (voir `src/lib/chariow.ts` — branchez-y l'endpoint exact de votre offre si celui-ci diffère).

## Notes d'implémentation

- **TikTok / Reels sans filigrane** : l'extracteur yt-dlp (côté Worker Render) expose un flux source propre
  (`play_addr`) distinct du flux filigrané ; l'application privilégie systématiquement les flux sans watermark.
- **Plateformes exigeant une authentification** (YouTube « Sign in to confirm you're not a bot », Instagram, etc.) :
  depuis une IP datacenter, certains contenus exigent des cookies. Exportez-les via
  `yt-dlp --cookies-from-browser firefox` puis montez le fichier sur le **Worker Render** et pointez
  `YTDLP_COOKIES_FILE` dessus (variable lue par `worker/server.js`).
- **HTML en IMAGE** : le mode *Code HTML* (capture navigateur html2canvas, JPG/PNG/SVG) fonctionne partout sans
  serveur. Le mode *URL* délègue à une API screenshot externe (`SCREENSHOT_API_TEMPLATE`), validée par
  `validateSafeExternalUrl` (anti-SSRF) avant tout appel.
- **Suppression d'arrière-plan** : modèle IA `@imgly/background-removal` exécuté **dans le navigateur**
  (WebAssembly + ONNX Runtime Web — aucune donnée envoyée) + post-traitement local (seuil alpha « tolérance »,
  adoucissement « feather »).
- **Historique** : chaque traitement écrit une entrée `MediaHistory` dans Neon (métadonnées uniquement — les
  fichiers d'images ne quittent jamais le navigateur, les vidéos transitent en direct CDN → navigateur).
- **Compte de démonstration** (aperçus) : `demo@webgiverse.com` / `demo1234` — désactivez
  `NEXT_PUBLIC_SHOW_DEMO=1` en production et supprimez l'utilisateur.

## Structure du projet

```
src/
├── app/
│   ├── page.tsx                  # Landing SaaS (hero + testeur, bento, tarifs, FAQ, footer)
│   ├── login/ register/          # Auth split-screen (SolaceUI)
│   ├── forgot-password/ reset-password/  # Récupération de mot de passe (même design)
│   ├── dashboard/                # Workspace Bento (sidebar, KPIs, dropzone, kanban, historique, paramètres)
│   │   ├── video/                # Téléchargeur vidéo & audio + Assistant IA
│   │   ├── images/[tool]/        # Les 13 outils image (route dynamique, 100 % navigateur)
│   │   ├── admin/                # Panneau d'administration (rôle ADMIN)
│   │   └── settings/             # Profil + activation de licence Chariow
│   ├── api/
│   │   ├── auth/                 # register · login · logout · me · google · github · forgot-password · reset-password
│   │   ├── video/                # info (cache Redis + Worker) · download (lien CDN direct)
│   │   ├── ai/                   # social-metadata · transcribe (URL → Worker → Whisper)
│   │   ├── tools/screenshot/     # capture d'URL externe sécurisée (anti-SSRF)
│   │   ├── history-log/          # journalisation JSON légère + quota (traitements navigateur)
│   │   ├── license/activate/     # activation manuelle d'une clé Chariow
│   │   ├── admin/                # users (GET/PATCH) · update-ytdlp (proxy Worker)
│   │   ├── history/ stats/ settings/
│   │   └── webhooks/chariow/     # webhook de paiement (APP_KEY ou HMAC)
├── components/                   # landing · auth · dashboard · tools · video · ui (shadcn)
├── lib/
│   ├── prisma.ts                 # singleton Neon + connection_limit + withDbRetry (PILIER 4)
│   ├── redis.ts                  # Upstash cache + rate limit 10/min/IP + client Worker (PILIER 3)
│   ├── security.ts               # validateSafeExternalUrl (anti-SSRF) · purge temporaire
│   ├── quotas.ts                 # checkAndIncrementQuota · refreshDailyUsage · consumeQuota
│   ├── image/client-processor.ts # tous les algorithmes canvas navigateur (PILIER 1)
│   └── ...                       # auth · plans · tools · chariow · mail · ai · oauth · image/record
└── proxy.ts                      # protection /dashboard (jose, Edge — convention Next.js 16)
worker/                           # Worker Render autonome (yt-dlp + ffmpeg) — PILIER 2
├── server.js                     # /info /download /audio-extract /update-ytdlp /files/:token
├── package.json
└── README.md                     # guide de déploiement Render
prisma/schema.prisma              # User (role, provider, quotas, resetToken, plan, licenseKey) · MediaHistory · Role
```

**Promouvoir un administrateur** : `UPDATE "User" SET role = 'ADMIN' WHERE email = 'vous@exemple.com';`
(via le SQL editor Neon ou `npx prisma studio`).

---

© Webgiverse — Tous droits réservés. Propulsé par Next.js, Vercel, Neon, Upstash, Render, Groq et Chariow.
Respectez le droit d'auteur des créateurs : téléchargez uniquement des contenus dont vous détenez les droits.
