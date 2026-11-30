import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { validateSafeExternalUrl, UnsafeUrlError, isSafePublicUrl } from "@/lib/security";
import { recordMediaHistory } from "@/lib/image/record";
import { detectPlatform } from "@/lib/tools";
import { callVideoWorker, enforceRateLimit, tooManyRequestsResponse } from "@/lib/redis";

export const runtime = "nodejs";

const downloadSchema = z.object({
  url: z.string().url("Veuillez saisir une URL valide"),
  format: z.string().min(1).max(40),
  quality: z.string().max(20).optional().default(""),
  title: z.string().max(240).optional(),
  platform: z.string().max(40).optional(),
});

/** Réponse du Worker Render `/download` */
interface WorkerDownloadResult {
  downloadUrl: string;
  filename: string;
  mimeType?: string;
  sizeBytes?: number | null;
  delivery?: string; // "direct-cdn" | "worker-file" (fichier expirant /files/:token)
}

/**
 * POST /api/video/download (PILIER 2 — corrige le 404)
 * ====================================================
 * Vercel ne télécharge JAMAIS le média : il ne fait que résoudre le lien.
 * 1. Rate limiting 10 req/min/IP (Upstash Redis, fallback mémoire).
 * 2. Session obligatoire + anti-SSRF sur l'URL source.
 * 3. POST ${VIDEO_WORKER_URL}/download avec x-worker-key :
 *    - contenu progressif  → URL CDN directe ("direct-cdn") ;
 *    - vidéo DASH/HLS      → fichier fusionné côté Worker, servi via un
 *      token expirant `/files/:token` sur le domaine Worker.
 * 4. Contrôle de sûreté du lien renvoyé (pas de privé/localhost).
 * 5. Journalisation dans MediaHistory (Neon) : le fichier ne transite
 *    jamais par Vercel — zéro bande passante serveur, zéro erreur 413.
 */
export async function POST(request: NextRequest) {
  // 1. Protection anti-abus
  const rate = await enforceRateLimit(request, "video");
  if (!rate.success) return tooManyRequestsResponse(rate);

  // 2. Authentification
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const parsed = downloadSchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Paramètres de téléchargement invalides" },
      { status: 400 }
    );
  }
  const { url, format, quality, title, platform } = parsed.data;

  // 3. Anti-SSRF sur l'URL source avant toute délégation
  try {
    await validateSafeExternalUrl(url);
  } catch (error) {
    const message = error instanceof UnsafeUrlError ? error.message : "URL interdite.";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const resolvedPlatform = platform || detectPlatform(url) || "generic";

  // 4. Délégation au Worker Render (yt-dlp + ffmpeg hors Vercel)
  let resolved: WorkerDownloadResult;
  try {
    resolved = await callVideoWorker<WorkerDownloadResult>({
      path: "/download",
      body: { url, format, quality },
      timeoutMs: 120_000, // fusion ffmpeg DASH possible : délai élargi
    });
    if (!resolved?.downloadUrl) {
      throw new Error("Le moteur vidéo n'a pas renvoyé de lien de téléchargement.");
    }
  } catch (error) {
    const raw = error instanceof Error ? error.message : String(error);
    console.error("[video/download]", raw);

    let message = "Téléchargement impossible pour le moment.";
    const low = raw.toLowerCase();
    if (low.includes("ce format n'est plus disponible") || low.includes("404") || low.includes("not available")) {
      message = "Ce format n'est plus disponible pour ce contenu — relancez une analyse.";
    } else if (low.includes("private") || low.includes("unavailable")) {
      message = "Ce contenu est privé, supprimé ou indisponible.";
    } else if (low.includes("timeout") || low.includes("timed out") || low.includes("network") || low.includes("fetch failed")) {
      message = "Délai dépassé côté moteur vidéo — réessayez dans quelques instants.";
    } else if (low.includes("moteur vidéo n'est pas configuré")) {
      message = raw;
    } else if (raw) {
      message = raw.slice(0, 200);
    }
    return NextResponse.json({ error: message }, { status: 502 });
  }

  // 5. Le lien doit pointer vers une destination publique saine (défense en profondeur)
  const linkSafety = await isSafePublicUrl(resolved.downloadUrl);
  if (!linkSafety.ok) {
    return NextResponse.json({ error: "Lien de téléchargement refusé par la politique de sécurité." }, { status: 502 });
  }

  // 6. Journalisation Neon (métadonnées uniquement — aucun octet de média)
  const filename = resolved.filename ?? `${(title ?? "media").replace(/[\\/:*?"<>|]/g, "").slice(0, 80)}`;
  try {
    await recordMediaHistory({
      userId: session.userId,
      mediaType: format.startsWith("mp3") || format.startsWith("m4a") ? "AUDIO" : "VIDEO",
      tool: "video-downloader",
      title: title ?? filename,
      platform: resolvedPlatform,
      sourceUrl: url,
      inputFormat: format.startsWith("thumbnail") ? "mp4" : format,
      outputFormat: format.startsWith("thumbnail") ? "jpg" : format.startsWith("mp3") ? "mp3" : format.startsWith("m4a") ? "m4a" : "mp4",
      fileCount: 1,
      status: "COMPLETED",
      meta: {
        format,
        quality,
        delivery: resolved.delivery ?? "direct-cdn",
        sizeBytes: resolved.sizeBytes ?? null,
        filename,
      },
    });
  } catch (error) {
    // L'historique ne doit jamais bloquer un téléchargement réussi
    console.error("[video/download] history:", error instanceof Error ? error.message : error);
  }

  return NextResponse.json({
    downloadUrl: resolved.downloadUrl,
    filename,
    mimeType: resolved.mimeType ?? "application/octet-stream",
    sizeBytes: resolved.sizeBytes ?? null,
    delivery: resolved.delivery ?? "direct-cdn",
  });
}
