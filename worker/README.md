# Webgiverse Drop — Worker Vidéo (Render)

Service autonome **yt-dlp + ffmpeg** appelé par l'application Vercel via
`VIDEO_WORKER_URL`. Vercel n'exécute jamais yt-dlp ni ffmpeg : toute la partie
vidéo lourde est déportée ici (PILIER 2).

## Endpoints (tous protégés par le header `x-worker-key`)

| Endpoint                | Méthode | Corps / Réponse                                                      |
| ----------------------- | ------- | -------------------------------------------------------------------- |
| `/health`               | GET     | `{ status: "ok" }` (sans authentification — probe Render)             |
| `/info`                 | POST    | `{ url }` → métadonnées + formats (JSON)                              |
| `/download`             | POST    | `{ url, format, quality }` → `{ downloadUrl, filename, mimeType }`    |
| `/audio-extract`        | POST    | `{ url }` → flux MP3 mono 64 kbps (binaire ≤ 20 Mo, `x-audio-title`)  |
| `/update-ytdlp`         | POST    | — → retélécharge le binaire yt-dlp depuis GitHub                      |
| `/files/:token`         | GET     | fichier MP4 fusionné (token 32 hex expirant, purge après 30 min)      |

`downloadUrl` est soit un **lien CDN direct** de la plateforme (TikTok,
Instagram, X, miniatures, flux progressifs ≤ 720p), soit un fichier
**fusionné côté worker** (`delivery: "worker-file"`) servi 30 minutes via un
token aléatoire pour les MP4 1080p/4K de YouTube (streams DASH séparés).

## Déploiement Render (gratuit)

1. Poussez ce dossier `worker/` sur votre dépôt GitHub.
2. Render → **New Web Service** → connectez le dépôt.
3. Réglages :
   - **Root Directory** : `worker`
   - **Runtime** : Node
   - **Build Command** : `npm install`
   - **Start Command** : `npm start`
4. Variables d'environnement :
   - `WORKER_API_KEY` = secret long aléatoire (ex. `openssl rand -hex 32`)
   - `WORKER_PUBLIC_URL` = `https://<votre-service>.onrender.com`
   - `YTDLP_COOKIES_FILE` (optionnel) = chemin d'un fichier cookies Netscape
5. Déployez, puis côté Vercel renseignez :
   - `VIDEO_WORKER_URL` = `https://<votre-service>.onrender.com`
   - `WORKER_API_KEY` = la même clé que ci-dessus.

> Note Render gratuit : le service s'endort après 15 min d'inactivité ; la
> première analyse après un sommeil prend ~30 s (réveil). Le plan payant
> supprime cette latence et est recommandé pour des milliers d'utilisateurs.

## Démarrage local

```bash
cd worker
WORKER_API_KEY=dev-key PORT=8080 npm start
# probe : curl http://localhost:8080/health
```
