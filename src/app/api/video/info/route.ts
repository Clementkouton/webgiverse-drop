import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createHash } from "crypto";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { refreshDailyUsage, quotaStatusFor, checkAndIncrementQuota, FREE_DAILY_VIDEO_LIMIT } from "@/lib/quotas";
import { validateSafeExternalUrl, UnsafeUrlError } from "@/lib/security";
import { detectPlatform } from "@/lib/tools";
import { callVideoWorker, enforceRateLimit, tooManyRequestsResponse, cacheGet, cacheSet, VIDEO_INFO_CACHE_TTL_SECONDS } from "@/lib/redis";

export const runtime = "nodejs";

const infoSchema = z.object({
  url: z.string().url("Veuillez saisir une URL valide"),
});

/** Contrat renvoyé par le Worker Render (yt-dlp exécuté hors Vercel) */
interface WorkerVideoInfo {
  id?: string;
  title?: string;
  author?: string;
  duration?: number;
  durationLabel?: string;
  viewCount?: number;
  likeCount?: number;
  uploadDate?: string;
  thumbnail?: string;
  isLive?: boolean;
  formats?: Array<{
    id: string;
    label: string;
    kind: "video" | "audio";
    height?: number;
    fps?: number;
    bitrate?: string;
    ext: string;
    sizeBytes?: number;
    noWatermark?: boolean;
  }>;
}

/**
 * POST /api/video/info (PILIER 2)
 * ===============================
 * 1. Rate limiting : 10 requêtes / minute / IP (Upstash Redis, fallback mémoire).
 * 2. Session + quota : l'analyse consomme 1 crédit vidéo du plan FREE (5 / jour).
 * 3. Anti-SSRF : validateSafeExternalUrl avant tout traitement.
 * 4. Cache Redis 60 min : une URL déjà analysée est renvoyée instantanément
 *    sans solliciter le Worker Render (ni consommer un crédit).
 * 5. Sinon : POST ${VIDEO_WORKER_URL}/info avec x-worker-key, mise en cache 1 h.
 * Vercel n'exécute jamais yt-dlp.
 */
export async function POST(request: NextRequest) {
  // 1. Protection anti-abus
  const rate = await enforceRateLimit(request, "video");
  if (!rate.success) return tooManyRequestsResponse(rate);

  // 2. Authentification + disponibilité du quota
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const parsed = infoSchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "URL invalide" }, { status: 400 });
  }
  const url = parsed.data.url.trim();

  // 3. Anti-SSRF
  try {
    await validateSafeExternalUrl(url);
  } catch (error) {
    const message = error instanceof UnsafeUrlError ? error.message : "URL interdite.";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const platform = detectPlatform(url) ?? "generic";
  const cacheKey = `wd:video:info:${createHash("sha256").update(url).digest("hex")}`;

  // 4. Cache Redis : résultat identique pendant 60 minutes, zéro coût worker
  const cached = await cacheGet<WorkerVideoInfo>(cacheKey);
  if (cached?.formats?.length) {
    return NextResponse.json({ ...buildResponse(platform, cached), cached: true });
  }

  // 5. Quota quotidien (consommé uniquement lors d'une vraie analyse worker)
  try {
    const user = await prisma.user.findUnique({ where: { id: session.userId } });
    if (!user) return NextResponse.json({ error: "Utilisateur introuvable" }, { status: 401 });
    const fresh = await refreshDailyUsage(user);
    const status = quotaStatusFor(fresh, "video");
    if (!status.unlimited && status.remaining <= 0) {
      const resetHours = Math.max(1, Math.ceil(status.resetInMs / (60 * 60 * 1000)));
      return NextResponse.json(
        {
          error: `Limite quotidienne atteinte (${FREE_DAILY_VIDEO_LIMIT} vidéos par jour pour le plan Gratuit). Réinitialisation dans ~${resetHours} h — passez au plan Pro pour un accès illimité et la 4K.`,
          upgrade: true,
        },
        { status: 429 }
      );
    }
    const consumed = await checkAndIncrementQuota(session.userId, "video");
    if (!consumed.allowed) {
      return NextResponse.json({ error: consumed.message ?? "Quota atteint", upgrade: true }, { status: 429 });
    }
  } catch (error) {
    console.error("[video/info] quota:", error);
    return NextResponse.json({ error: "Erreur de gestion des quotas — réessayez dans quelques instants." }, { status: 500 });
  }

  // 6. Délégation au Worker Render
  try {
    const info = await callVideoWorker<WorkerVideoInfo>({ path: "/info", body: { url }, timeoutMs: 90_000 });
    if (!info.formats?.length) {
      throw new Error("Aucune vidéo téléchargeable détectée sur ce lien.");
    }
    await cacheSet(cacheKey, info, VIDEO_INFO_CACHE_TTL_SECONDS);
    return NextResponse.json(buildResponse(platform, info));
  } catch (error) {
    const raw = error instanceof Error ? error.message : String(error);
    console.error("[video/info]", raw);

    let message = "Impossible d'analyser cette vidéo pour le moment.";
    const low = raw.toLowerCase();
    if (low.includes("private") || low.includes("unavailable") || low.includes("404")) {
      message = "Cette vidéo est privée, supprimée ou indisponible.";
    } else if (low.includes("sign in") || low.includes("cookies") || low.includes("login")) {
      message = "Cette plateforme exige une authentification pour ce contenu (cookies yt-dlp côté Worker).";
    } else if (low.includes("aucune vidéo") || low.includes("unsupported") || low.includes("no video")) {
      message = "Aucune vidéo téléchargeable détectée sur ce lien.";
    } else if (low.includes("timeout") || low.includes("timed out") || low.includes("network") || low.includes("fetch failed")) {
      message = "Délai dépassé en joignant le moteur vidéo. Vérifiez le lien ou réessayez.";
    } else if (low.includes("moteur vidéo n'est pas configuré")) {
      message = raw;
    }
    return NextResponse.json({ error: message }, { status: 502 });
  }
}

function buildResponse(platform: string, info: WorkerVideoInfo) {
  return {
    platform,
    id: String(info.id ?? ""),
    title: String(info.title ?? "Vidéo"),
    author: String(info.author ?? ""),
    duration: Number(info.duration ?? 0),
    durationLabel: String(info.durationLabel ?? ""),
    viewCount: info.viewCount,
    likeCount: info.likeCount,
    uploadDate: info.uploadDate,
    thumbnail: String(info.thumbnail ?? ""),
    isLive: Boolean(info.isLive),
    formats: (info.formats ?? []).map((f) => ({ ...f, noWatermark: f.noWatermark ?? true })),
    thumbnailOptions: [{ id: "thumbnail-max", label: "Miniature JPG · résolution maximale", ext: "jpg" }],
  };
}
