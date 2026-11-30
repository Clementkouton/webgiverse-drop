/**
 * Webgiverse Drop — Worker Vidéo (Render)
 * ========================================
 * Service autonome qui exécute yt-dlp + ffmpeg HORS de Vercel (PILIER 2).
 * Vercel l'appelle en POST avec le header `x-worker-key: WORKER_API_KEY`.
 *
 * Endpoints :
 *  GET  /health                  → { status: "ok" }
 *  POST /info                    → métadonnées + formats (JSON)
 *  POST /download                → lien direct CDN ou fichier fusionné (JSON)
 *  POST /audio-extract           → flux MP3 mono 64 kbps (binaire, x-audio-title)
 *  POST /update-ytdlp            → retélécharge le binaire yt-dlp (JSON)
 *  GET  /files/:token            → fichier fusionné/transcodé (expiring token)
 *
 * Variables d'environnement :
 *  WORKER_API_KEY      (obligatoire) secret partagé avec Vercel
 *  WORKER_PUBLIC_URL   (optionnel) URL publique Render, sinon déduite de la requête
 *  YTDLP_COOKIES_FILE  (optionnel) cookies Netscape pour contenus privés
 *  PORT                (Render l'injecte automatiquement)
 *
 * Déploiement Render : Web Service → racine du repo /worker → `npm start`.
 */

const path = require("path");
const fs = require("fs");
const os = require("os");
const crypto = require("crypto");
const express = require("express");
const YTDlpWrapImport = require("yt-dlp-wrap");
const ffmpegStatic = require("ffmpeg-static");

// Compatibilité interop CJS/ESM du paquet yt-dlp-wrap
const YTDlpWrapClass = YTDlpWrapImport.default ? ? YTDlpWrapImport;

const PORT = Number(process.env.PORT || 8080);
const WORKER_API_KEY = process.env.WORKER_API_KEY || "";
const BIN_DIR = path.join(__dirname, "bin");
const BIN_NAME = process.platform === "win32" ? "yt-dlp.exe" : "yt-dlp";
const STANDALONE_BIN = path.join(BIN_DIR, BIN_NAME);
const FFMPEG_PATH = process.env.FFMPEG_PATH || ffmpegStatic;
const FILES_DIR = path.join(os.tmpdir(), "webgiverse-worker-files");
const FILE_TTL_MS = 30 * 60 * 1000; // fichiers fusionnés purgés après 30 min
const MAX_DURATION_SECONDS = 30 * 60; // garde-fou audio-extract (30 min)

let instancePromise = null;
const app = express();
app.use(express.json({ limit: "256kb" }));

/* ------------------------------------------------------------------ */
/* Binaire yt-dlp                                                      */
/* ------------------------------------------------------------------ */

async function resolveBinary() {
    if (process.env.YTDLP_PATH && fs.existsSync(process.env.YTDLP_PATH)) {
        return process.env.YTDLP_PATH;
    }
    if (fs.existsSync(STANDALONE_BIN)) return STANDALONE_BIN;
    fs.mkdirSync(BIN_DIR, { recursive: true });
    const tempBin = `${STANDALONE_BIN}.download-${Date.now()}`;
    await YTDlpWrapClass.downloadFromGithub(tempBin);
    if (process.platform !== "win32") fs.chmodSync(tempBin, 0o755);
    fs.rmSync(STANDALONE_BIN, { force: true });
    fs.renameSync(tempBin, STANDALONE_BIN);
    return STANDALONE_BIN;
}

async function getYtDlp() {
    if (!instancePromise) {
        instancePromise = resolveBinary().then((bin) => new YTDlpWrapClass(bin));
    }
    try {
        return await instancePromise;
    } catch {
        instancePromise = null;
        throw new Error("Impossible d'initialiser yt-dlp (téléchargement du binaire en échec).");
    }
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function assertAuth(req) {
    if (!WORKER_API_KEY) {
        return "WORKER_API_KEY n'est pas définie côté Worker — refus d'appel.";
    }
    if (req.get("x-worker-key") !== WORKER_API_KEY) {
        return "Clé worker invalide.";
    }
    return null;
}

function formatDuration(seconds) {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    return `${m}:${String(s).padStart(2, "0")}`;
}

function sanitizeTitle(raw) {
    return String(raw || "telechargement").replace(/[\\/:*?"<>|]/g, "").trim().slice(0, 80) || "telechargement";
}

function execYtDlp(args, timeoutMs = 90 _000) {
    return getYtDlp().then((ytDlp) => ytDlp.execPromise(args));
}

function baseYtDlpArgs(url) {
    const args = [url, "--no-warnings", "--no-playlist", "--socket-timeout", "20", "--retries", "3"];
    // Proxy résidentiel (optionnel, PILIER simplification) : YTDLP_PROXY="http://user:pass@host:port"
    // Contourne les blocages d'IP datacenter (YouTube "Sign in to confirm", TikTok)
    // sans entretenir de cookies. Priorité : proxy d'abord, cookies en complément.
    if (process.env.YTDLP_PROXY) {
        args.push("--proxy", process.env.YTDLP_PROXY);
    }
    if (process.env.YTDLP_COOKIES_FILE && fs.existsSync(process.env.YTDLP_COOKIES_FILE)) {
        args.push("--cookies", process.env.YTDLP_COOKIES_FILE);
    }
    return args;
}

/** Exécute yt-dlp et attend la fin (téléchargement de fichier) */
function execYtDlpToFile(args, timeoutMs = 240 _000) {
    return new Promise(async(resolve, reject) => {
        try {
            const ytDlp = await getYtDlp();
            const controller = setTimeout(() => reject(new Error("Délai dépassé : la plateforme ne répond pas.")), timeoutMs);
            const proc = ytDlp.exec(args);
            proc.on("close", (code) => {
                clearTimeout(controller);
                if (code === 0) resolve();
                else reject(new Error(`yt-dlp a échoué (code ${code}). Le contenu est peut-être privé, supprimé ou protégé.`));
            });
            proc.on("error", (err) => {
                clearTimeout(controller);
                reject(err);
            });
        } catch (err) {
            reject(err);
        }
    });
}

/* ------------------------------------------------------------------ */
/* GET /health                                                         */
/* ------------------------------------------------------------------ */

app.get("/health", (_req, res) => {
    res.json({ status: "ok", service: "webgiverse-drop-video-worker", ffmpeg: fs.existsSync(String(FFMPEG_PATH)) });
});

/* ------------------------------------------------------------------ */
/* POST /info — métadonnées + formats                                  */
/* ------------------------------------------------------------------ */

app.post("/info", async(req, res) => {
            const denied = assertAuth(req);
            if (denied) return res.status(401).json({ error: denied });

            const { url } = req.body ? ? {};
            if (!url || typeof url !== "string") return res.status(400).json({ error: "URL manquante." });

            try {
                const raw = await execYtDlp([...baseYtDlpArgs(url), "--dump-single-json"], 90 _000);
                const info = JSON.parse(raw);
                const allFormats = Array.isArray(info.formats) ? info.formats : [];

                const hasWatermark = (f) => {
                    const id = String(f.format_id ? ? "").toLowerCase();
                    const note = String(f.format_note ? ? "").toLowerCase();
                    return id.includes("watermark") || note.includes("watermark") || id.includes("wm");
                };

                // ---- Flux vidéo par qualité cible (le client fusionne au besoin) ----
                const targetQualities = [2160, 1440, 1080, 720, 480, 360];
                const labelMap = { 2160: "4K Ultra HD", 1440: "1440p QHD", 1080: "1080p Full HD", 720: "720p HD", 480: "480p SD", 360: "360p" };
                const formats = [];

                for (const target of targetQualities) {
                    const candidates = allFormats
                        .filter((f) => Number(f.height ? ? 0) > 0 && Number(f.height) <= target && f.vcodec && f.vcodec !== "none")
                        .filter((f) => !hasWatermark(f) || allFormats.every((g) => hasWatermark(g)))
                        .sort((a, b) => Number(b.height ? ? 0) - Number(a.height ? ? 0) || Number(b.tbr ? ? 0) - Number(a.tbr ? ? 0));

                    const best = candidates[0];
                    if (!best) continue;
                    const h = Number(best.height);
                    if (formats.some((v) => v.height === h)) continue;

                    // Un flux « progressif » (vidéo+audio combinés) permet un lien CDN direct ;
                    // sinon le fichier devra être fusionné côté worker.
                    const progressive = allFormats.find(
                        (f) => Number(f.height ? ? 0) === h && f.vcodec !== "none" && f.acodec !== "none"
                    );
                    const sizeBytes = Number(best.filesize ? ? best.filesize_approx ? ? 0) || undefined;

                    formats.push({
                                id: `mp4-${h}`,
                                label: `${labelMap[h] ?? `${h}p`} · MP4`,
        kind: "video",
        height: h,
        fps: Number(best.fps ?? 30),
        ext: "mp4",
        sizeBytes,
        noWatermark: !hasWatermark(best),
        direct: Boolean(progressive),
        formatId: String(best.format_id ?? ""),
        progressiveFormatId: progressive ? String(progressive.format_id) : null,
        progressiveUrl: progressive ? String(progressive.url ?? "") : null,
      });
    }

    formats.sort((a, b) => (b.height ?? 0) - (a.height ?? 0));
    if (formats.length === 0 && allFormats.some((f) => f.vcodec && f.vcodec !== "none")) {
      formats.push({ id: "mp4-best", label: "Meilleure qualité · MP4", kind: "video", ext: "mp4", noWatermark: true, direct: false, formatId: "bv*+ba/b" });
    }

    // ---- Flux audio ----
    formats.push(
      { id: "mp3-320", label: "MP3 · 320 kbps", kind: "audio", bitrate: "320 kbps", ext: "mp3", noWatermark: true, direct: false },
      { id: "mp3-128", label: "MP3 · 128 kbps", kind: "audio", bitrate: "128 kbps", ext: "mp3", noWatermark: true, direct: false },
      { id: "m4a-best", label: "M4A · qualité native", kind: "audio", ext: "m4a", noWatermark: true, direct: false }
    );

    res.json({
      id: String(info.id ?? ""),
      title: String(info.title ?? "Vidéo sans titre"),
      author: String(info.uploader ?? info.channel ?? "Auteur inconnu"),
      duration: Number(info.duration ?? 0),
      durationLabel: formatDuration(Number(info.duration ?? 0)),
      viewCount: info.view_count ? Number(info.view_count) : undefined,
      likeCount: info.like_count ? Number(info.like_count) : undefined,
      uploadDate: info.upload_date
        ? `${String(info.upload_date).slice(0, 4)}-${String(info.upload_date).slice(4, 6)}-${String(info.upload_date).slice(6, 8)}`
        : undefined,
      thumbnail: String(info.thumbnail ?? (Array.isArray(info.thumbnails) && info.thumbnails.length ? String(info.thumbnails[info.thumbnails.length - 1].url ?? "") : "")),
      isLive: Boolean(info.is_live),
      formats,
    });
  } catch (error) {
    console.error("[worker/info]", error.message ?? error);
    res.status(502).json({ error: error.message ?? "Analyse yt-dlp impossible." });
  }
});

/* ------------------------------------------------------------------ */
/* POST /download — résolution du lien direct                          */
/* ------------------------------------------------------------------ */

app.post("/download", async (req, res) => {
  const denied = assertAuth(req);
  if (denied) return res.status(401).json({ error: denied });

  const { url, format, quality } = req.body ?? {};
  if (!url || typeof url !== "string") return res.status(400).json({ error: "URL manquante." });
  const fmt = String(format ?? "");

  try {
    // ---- Miniature : URL CDN directe de la plateforme ----
    if (fmt.startsWith("thumbnail")) {
      const raw = await execYtDlp([...baseYtDlpArgs(url), "--dump-single-json"], 90_000);
      const info = JSON.parse(raw);
      const thumbs = Array.isArray(info.thumbnails) ? info.thumbnails : [];
      const bestThumb = String(info.thumbnail ?? (thumbs.length ? thumbs[thumbs.length - 1].url : ""));
      if (!bestThumb) return res.status(404).json({ error: "Aucune miniature disponible pour ce contenu." });
      return res.json({
        downloadUrl: bestThumb,
        filename: `${sanitizeTitle(info.title)}-miniature.jpg`,
        mimeType: "image/jpeg",
        delivery: "direct-cdn",
      });
    }

    // ---- Audio MP3/M4A : transcodage ffmpeg côté worker ----
    if (fmt.startsWith("mp3") || fmt.startsWith("m4a")) {
      const audio = await extractAudioFile(req, url, fmt);
      return res.json(audio);
    }

    // ---- Vidéo ----
    const raw = await execYtDlp([...baseYtDlpArgs(url), "--dump-single-json"], 90_000);
    const info = JSON.parse(raw);
    const allFormats = Array.isArray(info.formats) ? info.formats : [];
    const requestedHeight = Number(fmt.replace("mp4-", ""));

    let chosen = null;
    if (fmt === "mp4-best") {
      chosen = allFormats
        .filter((f) => f.vcodec && f.vcodec !== "none")
        .sort((a, b) => Number(b.height ?? 0) - Number(a.height ?? 0) || Number(b.tbr ?? 0) - Number(a.tbr ?? 0))[0] ?? null;
    } else if (Number.isFinite(requestedHeight) && requestedHeight > 0) {
      // Correspond exactement à l'entrée /info pour réutiliser son état `direct`
      const progressiveEntry = allFormats.find(
        (f) => Number(f.height ?? 0) === requestedHeight && f.vcodec !== "none" && f.acodec !== "none"
      );
      if (progressiveEntry?.url) {
        return res.json({
          downloadUrl: String(progressiveEntry.url),
          filename: `${sanitizeTitle(info.title)}-${requestedHeight}p.${String(progressiveEntry.ext ?? "mp4")}`,
          mimeType: "video/mp4",
          sizeBytes: Number(progressiveEntry.filesize ?? progressiveEntry.filesize_approx ?? 0) || null,
          delivery: "direct-cdn",
        });
      }
      chosen = allFormats
        .filter((f) => Number(f.height ?? 0) === requestedHeight && f.vcodec && f.vcodec !== "none")
        .sort((a, b) => Number(b.tbr ?? 0) - Number(a.tbr ?? 0))[0] ?? null;
    }

    if (!chosen) return res.status(404).json({ error: "Ce format n'est plus disponible pour cette vidéo." });

    // Flux fusionné vidéo+audio nécessaire : traitement worker + fichier expirant
    const merged = await downloadAndMerge(req, chosen, info);
    return res.json(merged);
  } catch (error) {
    console.error("[worker/download]", error.message ?? error);
    res.status(502).json({ error: error.message ?? "Résolution du téléchargement impossible." });
  }
});

/* ------------------------------------------------------------------ */
/* POST /audio-extract — MP3 mono 64 kbps (pipeline Whisper)           */
/* ------------------------------------------------------------------ */

app.post("/audio-extract", async (req, res) => {
  const denied = assertAuth(req);
  if (denied) return res.status(401).json({ error: denied });

  const { url } = req.body ?? {};
  if (!url || typeof url !== "string") return res.status(400).json({ error: "URL manquante." });

  const jobDir = fs.mkdtempSync(path.join(os.tmpdir(), "audio-extract-"));
  try {
    const raw = await execYtDlp([...baseYtDlpArgs(url), "--dump-single-json"], 60_000);
    const info = JSON.parse(raw);
    const duration = Number(info.duration ?? 0);
    if (duration > MAX_DURATION_SECONDS) {
      return res.status(413).json({ error: "Vidéo trop longue pour la transcription (30 minutes maximum)." });
    }

    await execYtDlpToFile(
      [
        ...baseYtDlpArgs(url),
        "-f", "bestaudio/best",
        "-x", "--audio-format", "mp3",
        "--audio-quality", "64K",
        "--ffmpeg-location", String(FFMPEG_PATH),
        "--postprocessor-args", "ffmpeg:-ac 1 -ar 16000",
        "-o", path.join(jobDir, "audio.%(ext)s"),
      ],
      240_000
    );

    const produced = fs.readdirSync(jobDir).filter((f) => f.startsWith("audio."));
    if (produced.length === 0) throw new Error("Extraction audio impossible — aucun fichier produit.");
    const audioPath = path.join(jobDir, produced[0]);
    const stat = fs.statSync(audioPath);

    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Content-Length", stat.size);
    res.setHeader("x-audio-title", String(info.title ?? "transcription").slice(0, 120));
    fs.createReadStream(audioPath).pipe(res).on("close", () => fs.rmSync(jobDir, { recursive: true, force: true }));
  } catch (error) {
    fs.rmSync(jobDir, { recursive: true, force: true });
    console.error("[worker/audio-extract]", error.message ?? error);
    res.status(502).json({ error: error.message ?? "Extraction audio impossible." });
  }
});

/* ------------------------------------------------------------------ */
/* POST /update-ytdlp                                                  */
/* ------------------------------------------------------------------ */

app.post("/update-ytdlp", async (req, res) => {
  const denied = assertAuth(req);
  if (denied) return res.status(401).json({ error: denied });

  try {
    fs.mkdirSync(BIN_DIR, { recursive: true });
    const tempBin = `${STANDALONE_BIN}.download-${Date.now()}`;
    await YTDlpWrapClass.downloadFromGithub(tempBin);
    if (process.platform !== "win32") fs.chmodSync(tempBin, 0o755);
    fs.rmSync(STANDALONE_BIN, { force: true });
    fs.renameSync(tempBin, STANDALONE_BIN);
    instancePromise = null;

    let version = "";
    try {
      version = (await execYtDlp(["--version"])).trim();
    } catch {
      /* version indicative seulement */
    }
    const sizeBytes = fs.statSync(STANDALONE_BIN).size;
    res.json({
      message: `yt-dlp mis à jour sur le Worker Render (dernière version, ${(sizeBytes / (1024 * 1024)).toFixed(1)} Mo).`,
      version,
    });
  } catch (error) {
    console.error("[worker/update-ytdlp]", error.message ?? error);
    res.status(502).json({ error: "Retéléchargement du binaire yt-dlp impossible (GitHub injoignable ?)." });
  }
});

/* ------------------------------------------------------------------ */
/* GET /files/:token — fichiers fusionnés (tokens expirants)           */
/* ------------------------------------------------------------------ */

app.get("/files/:token", (req, res) => {
  const token = String(req.params.token ?? "");
  const safe = path.join(FILES_DIR, `${token}.mp4`);
  if (!/^([a-f0-9]{32})$/.test(token) || !safe.startsWith(FILES_DIR) || !fs.existsSync(safe)) {
    return res.status(404).json({ error: "Fichier introuvable ou expiré — relancez le téléchargement." });
  }
  const name = String(req.query.name ?? "webgiverse-drop.mp4").replace(/[\\/:*?"<>|]/g, "").slice(0, 100);
  res.setHeader("Content-Type", "video/mp4");
  res.setHeader("Content-Disposition", `attachment; filename="${name}"`);
  fs.createReadStream(safe).pipe(res);
});

/* ------------------------------------------------------------------ */
/* Fusion vidéo+audio + helpers fichiers                               */
/* ------------------------------------------------------------------ */

function publicBaseUrl(req) {
  return (process.env.WORKER_PUBLIC_URL || `${req.protocol}://${req.get("host")}`).replace(/\/$/, "");
}

async function downloadAndMerge(req, chosen, info) {
  fs.mkdirSync(FILES_DIR, { recursive: true });
  const token = crypto.randomBytes(16).toString("hex");
  const outTemplate = path.join(FILES_DIR, `${token}.%(ext)s`);

  await execYtDlpToFile(
    [
      ...baseYtDlpArgs(url),
      "-f", `${String(chosen.format_id)}+bestaudio/${String(chosen.format_id)}/bv*+ba/b`,
      "--merge-output-format", "mp4",
      "--ffmpeg-location", String(FFMPEG_PATH),
      "-o", outTemplate,
    ],
    300_000
  );

  const produced = fs.readdirSync(FILES_DIR).filter((f) => f.startsWith(token));
  if (produced.length === 0) throw new Error("La fusion vidéo+audio n'a produit aucun fichier.");
  // yt-dlp peut renommer (mkv → mp4) : on retrouve le fichier final
  const finalFile = produced.find((f) => f.endsWith(".mp4")) ?? produced[0];
  const finalPath = path.join(FILES_DIR, finalFile);
  if (!finalFile.endsWith(".mp4")) {
    const renamed = path.join(FILES_DIR, `${token}.mp4`);
    fs.renameSync(finalPath, renamed);
  }

  return {
    downloadUrl: `${publicBaseUrl(req)}/files/${token}?name=${encodeURIComponent(sanitizeTitle(info.title))}`,
    filename: `${sanitizeTitle(info.title)}.mp4`,
    mimeType: "video/mp4",
    sizeBytes: fs.statSync(finalPath).size,
    delivery: "worker-file",
    expiresInSeconds: FILE_TTL_MS / 1000,
  };
}

async function extractAudioFile(req, url, fmt) {
  fs.mkdirSync(FILES_DIR, { recursive: true });
  const token = crypto.randomBytes(16).toString("hex");
  const ext = fmt.startsWith("m4a") ? "m4a" : "mp3";
  const outTemplate = path.join(FILES_DIR, `${token}.%(ext)s`);

  const args = [
    ...baseYtDlpArgs(url),
    "-f", "bestaudio/best",
    "-x",
  ];
  if (ext === "mp3") {
    const bitrate = fmt === "mp3-128" ? "128K" : "320K";
    args.push("--audio-format", "mp3", "--audio-quality", bitrate);
  } else {
    args.push("--audio-format", "m4a");
  }
  args.push("--ffmpeg-location", String(FFMPEG_PATH), "-o", outTemplate);
  await execYtDlpToFile(args, 300_000);

  const produced = fs.readdirSync(FILES_DIR).filter((f) => f.startsWith(token));
  if (produced.length === 0) throw new Error("La conversion audio n'a produit aucun fichier.");
  const finalFile = produced.find((f) => f.endsWith(`.${ext}`)) ?? produced[0];

  // Le fichier audio est renommé en .mp4 pour être servi par /files (contrat unique)
  const finalPath = path.join(FILES_DIR, finalFile);
  const servedPath = path.join(FILES_DIR, `${token}.mp4`);
  if (finalPath !== servedPath) fs.renameSync(finalPath, servedPath);

  const rawInfo = await execYtDlp([...baseYtDlpArgs(url), "--dump-single-json", "--skip-download"], 60_000);
  const info = JSON.parse(rawInfo);

  return {
    downloadUrl: `${publicBaseUrl(req)}/files/${token}?name=${encodeURIComponent(sanitizeTitle(info.title))}`,
    filename: `${sanitizeTitle(info.title)}.${ext}`,
    mimeType: ext === "mp3" ? "audio/mpeg" : "audio/mp4",
    delivery: "worker-file",
    expiresInSeconds: FILE_TTL_MS / 1000,
  };
}

/* ------------------------------------------------------------------ */
/* Purge périodique des fichiers expirés                               */
/* ------------------------------------------------------------------ */

setInterval(() => {
  try {
    if (!fs.existsSync(FILES_DIR)) return;
    const now = Date.now();
    for (const f of fs.readdirSync(FILES_DIR)) {
      const full = path.join(FILES_DIR, f);
      try {
        if (now - fs.statSync(full).mtimeMs > FILE_TTL_MS) fs.rmSync(full, { force: true });
      } catch {
        /* ignoré */
      }
    }
  } catch {
    /* ignoré */
  }
}, 5 * 60 * 1000);

/* ------------------------------------------------------------------ */
/* Démarrage                                                           */
/* ------------------------------------------------------------------ */

app.listen(PORT, () => {
  console.log(`[worker] Webgiverse Drop Video Worker démarré sur le port ${PORT}`);
  if (!WORKER_API_KEY) {
    console.warn("[worker] ATTENTION : WORKER_API_KEY n'est pas définie — tous les appels seront refusés.");
  }
  getYtDlp()
    .then(() => console.log("[worker] binaire yt-dlp prêt."))
    .catch((err) => console.error("[worker] initialisation yt-dlp en échec :", err.message));
});