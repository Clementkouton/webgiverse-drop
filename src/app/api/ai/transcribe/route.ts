import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { transcribeAudio, buildSrt } from "@/lib/ai";
import { validateSafeExternalUrl, UnsafeUrlError } from "@/lib/security";
import { recordMediaHistory } from "@/lib/image/record";
import { detectPlatform } from "@/lib/tools";
import { enforceRateLimit, tooManyRequestsResponse, callVideoWorker } from "@/lib/redis";

export const runtime = "nodejs";

const schema = z.object({
  url: z.string().url("Veuillez saisir une URL valide"),
  format: z.enum(["txt", "srt"]).default("txt"),
  language: z.string().min(2).max(5).default("fr"),
});

const MAX_AUDIO_BYTES = 25 * 1024 * 1024; // 25 Mo (limite Whisper)

/**
 * POST /api/ai/transcribe (PILIER 2 — corrige l'erreur 413)
 * ========================================================
 * Le client n'envoie JAMAIS de fichier audio à Vercel (limite 4,5 Mo → 413).
 * 1. Rate limiting AI (10 req/min/IP) + session + anti-SSRF.
 * 2. POST ${VIDEO_WORKER_URL}/audio-extract : le Worker (Render) télécharge
 *    la vidéo et renvoie un MP3 mono 64 kbps léger (< 20 Mo).
 * 3. Le flux audio est transmis directement à Groq Whisper (whisper-large-v3),
 *    avec bascule automatique sur Cloudflare Workers AI (@cf/openai/whisper).
 * 4. Réponse : texte brut (.txt) ou sous-titres (.srt) en téléchargement.
 */
export async function POST(request: NextRequest) {
  const rate = await enforceRateLimit(request, "ai");
  if (!rate.success) return tooManyRequestsResponse(rate);

  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const parsed = schema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Données invalides" }, { status: 400 });
  }

  const { format, language } = parsed.data;
  const url = parsed.data.url.trim();

  try {
    await validateSafeExternalUrl(url);
  } catch (error) {
    const message = error instanceof UnsafeUrlError ? error.message : "URL interdite.";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  try {
    // 1. Extraction audio légère par le Worker Render (MP3 mono 64 kbps < 20 Mo)
    const res = await callVideoWorkerRawAudio(url);
    const declaredLength = Number(res.headers.get("Content-Length") ?? 0);
    if (declaredLength > MAX_AUDIO_BYTES) {
      return NextResponse.json(
        { error: "Flux audio trop volumineux pour la transcription (25 Mo max). Essayez une vidéo plus courte." },
        { status: 413 }
      );
    }
    const audio = Buffer.from(await res.arrayBuffer());
    if (audio.byteLength > MAX_AUDIO_BYTES) {
      return NextResponse.json(
        { error: "Flux audio trop volumineux pour la transcription (25 Mo max). Essayez une vidéo plus courte." },
        { status: 413 }
      );
    }
    const dispositionName = sanitizeTitle(
      res.headers.get("x-audio-title") ?? "transcription"
    );

    // 2. Transcription Whisper (Groq → bascule Cloudflare)
    const { text, segments, provider } = await transcribeAudio(audio, "audio.mp3", "audio/mpeg", language);

    // 3. Historique Neon (non bloquant)
    recordMediaHistory({
      userId: session.userId,
      mediaType: "AUDIO",
      tool: "ai-transcribe",
      title: `${dispositionName} (transcription ${format.toUpperCase()})`,
      platform: detectPlatform(url),
      sourceUrl: url,
      outputFormat: format,
      meta: { provider, chars: text.length, segments: segments.length, pipeline: "worker-audio-extract" },
    }).catch(() => undefined);

    // 4. Réponse en téléchargement direct
    if (format === "srt") {
      const srt = buildSrt(text, segments);
      return new NextResponse(srt, {
        headers: {
          "Content-Type": "application/x-subrip; charset=utf-8",
          "Content-Disposition": `attachment; filename="${dispositionName}.srt"`,
          "X-Transcription-Provider": provider,
        },
      });
    }

    return new NextResponse(text, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Content-Disposition": `attachment; filename="${dispositionName}.txt"`,
        "X-Transcription-Provider": provider,
      },
    });
  } catch (error) {
    const raw = error instanceof Error ? error.message : String(error);
    console.error("[ai/transcribe]", raw);
    const low = raw.toLowerCase();
    let message = "Transcription impossible pour le moment.";
    if (low.includes("private") || low.includes("unavailable") || low.includes("404")) {
      message = "Cette vidéo est privée, supprimée ou indisponible.";
    } else if (low.includes("sign in") || low.includes("cookies")) {
      message = "Cette plateforme exige une authentification (cookies yt-dlp côté Worker).";
    } else if (low.includes("trop longue") || low.includes("too long")) {
      message = "Vidéo trop longue pour la transcription (30 minutes maximum).";
    } else if (low.includes("moteur") || low.includes("groq") || low.includes("cloudflare")) {
      message = raw;
    } else if (low.includes("moteur vidéo n'est pas configuré")) {
      message = raw;
    }
    return NextResponse.json({ error: message }, { status: 502 });
  }
}

/**
 * Appel direct au Worker avec réponse binaire (MP3).
 * callVideoWorker parse du JSON ; ici le Worker renvoie le flux audio brut
 * accompagné d'un en-tête `x-audio-title` pour nommer le téléchargement.
 */
async function callVideoWorkerRawAudio(url: string): Promise<Response> {
  const base = process.env.VIDEO_WORKER_URL;
  const key = process.env.WORKER_API_KEY;
  if (!base || !key) {
    throw new Error(
      "Le moteur vidéo n'est pas configuré. Renseignez VIDEO_WORKER_URL et WORKER_API_KEY dans les variables d'environnement."
    );
  }
  const res = await fetch(`${base.replace(/\/$/, "")}/audio-extract`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-worker-key": key },
    body: JSON.stringify({ url }),
    signal: AbortSignal.timeout(240_000), // extraction ffmpeg jusqu'à 4 min côté worker
    cache: "no-store",
  });

  if (!res.ok) {
    const payload = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(payload.error ?? `Extraction audio impossible (HTTP ${res.status}).`);
  }
  return res;
}

function sanitizeTitle(raw: string): string {
  return raw.replace(/[\\/:*?"<>|]/g, "").trim().slice(0, 80) || "transcription";
}
