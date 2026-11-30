import "server-only";

/**
 * Moteur IA Webgiverse Drop
 * =========================
 * 1. PREMIER CHOIX — Groq (https://groq.com) : inference LPU ultra-rapide.
 *    - Texte    : llama-3.3-70b-versatile
 *    - Audio    : whisper-large-v3 (transcription + segments pour SRT)
 * 2. BASCULE AUTOMATIQUE — Cloudflare Workers AI en cas d'erreur / quota :
 *    - Texte    : @cf/meta/llama-3.1-8b-instruct
 *    - Audio    : @cf/openai/whisper
 *
 * Variables d'environnement :
 *  - GROQ_API_KEY, CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN
 */

const GROQ_CHAT_URL = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_TRANSCRIBE_URL = "https://api.groq.com/openai/v1/audio/transcriptions";

const GROQ_TEXT_MODEL = "llama-3.3-70b-versatile";
const CF_TEXT_MODEL = "@cf/meta/llama-3.1-8b-instruct";
const GROQ_WHISPER_MODEL = "whisper-large-v3";
const CF_WHISPER_MODEL = "@cf/openai/whisper";

/* ------------------------------------------------------------------ */
/* Texte                                                               */
/* ------------------------------------------------------------------ */

export interface AiChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface AiTextResult {
  text: string;
  provider: "groq" | "cloudflare";
}

function cfTextUrl(): string {
  const account = process.env.CLOUDFLARE_ACCOUNT_ID;
  if (!account) return "";
  return `https://api.cloudflare.com/client/v4/accounts/${account}/ai/run/${CF_TEXT_MODEL}`;
}

/** Appelle Groq puis bascule sur Cloudflare Workers AI en cas d'échec */
export async function generateText(messages: AiChatMessage[], options?: { temperature?: number; maxTokens?: number; jsonMode?: boolean }): Promise<AiTextResult> {
  const groqKey = process.env.GROQ_API_KEY;

  if (groqKey) {
    try {
      const res = await fetch(GROQ_CHAT_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${groqKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: GROQ_TEXT_MODEL,
          messages,
          temperature: options?.temperature ?? 0.7,
          max_tokens: options?.maxTokens ?? 1024,
          ...(options?.jsonMode ? { response_format: { type: "json_object" } } : {}),
        }),
        signal: AbortSignal.timeout(30_000),
      });

      if (res.ok) {
        const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
        const text = data.choices?.[0]?.message?.content?.trim();
        if (text) return { text, provider: "groq" };
      } else {
        console.warn(`[ai] Groq ${res.status} — bascule Cloudflare (${(await res.text()).slice(0, 120)})`);
      }
    } catch (error) {
      console.warn("[ai] Groq indisponible — bascule Cloudflare :", error instanceof Error ? error.message : error);
    }
  }

  // --- Bascule Cloudflare Workers AI ---
  const cfUrl = cfTextUrl();
  const cfToken = process.env.CLOUDFLARE_API_TOKEN;
  if (!cfUrl || !cfToken) {
    throw new Error(
      "Aucun moteur IA disponible. Configurez GROQ_API_KEY (ou CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_API_TOKEN) dans les variables d'environnement."
    );
  }

  const system = messages.find((m) => m.role === "system")?.content;
  const rest = messages.filter((m) => m.role !== "system");
  const res = await fetch(cfUrl, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cfToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messages: [
        ...(system ? [{ role: "system", content: system }] : []),
        ...rest.map((m) => ({ role: m.role, content: m.content })),
      ],
      max_tokens: options?.maxTokens ?? 1024,
    }),
    signal: AbortSignal.timeout(45_000),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`Cloudflare Workers AI en échec (${res.status}) : ${detail.slice(0, 160)}`);
  }
  const data = (await res.json()) as { result?: { response?: string } };
  const text = data.result?.response?.trim();
  if (!text) throw new Error("Cloudflare Workers AI a renvoyé une réponse vide.");
  return { text, provider: "cloudflare" };
}

/* ------------------------------------------------------------------ */
/* Transcription (Whisper)                                             */
/* ------------------------------------------------------------------ */

export interface WhisperSegment {
  start: number; // secondes
  end: number;
  text: string;
}

export interface TranscriptionResult {
  text: string;
  segments: WhisperSegment[];
  provider: "groq" | "cloudflare";
}

function cfWhisperUrl(): string {
  const account = process.env.CLOUDFLARE_ACCOUNT_ID;
  if (!account) return "";
  return `https://api.cloudflare.com/client/v4/accounts/${account}/ai/run/${CF_WHISPER_MODEL}`;
}

/**
 * Transcrit un fichier audio via Whisper (Groq en premier, Cloudflare en secours).
 * `audio` : Buffer du fichier (mp3/m4a/wav/webm/ogg ≤ 25 Mo).
 */
export async function transcribeAudio(audio: Buffer, filename: string, mimeType: string, language = "fr"): Promise<TranscriptionResult> {
  const groqKey = process.env.GROQ_API_KEY;

  if (groqKey) {
    try {
      const form = new FormData();
      form.append("file", new Blob([new Uint8Array(audio)], { type: mimeType }), filename);
      form.append("model", GROQ_WHISPER_MODEL);
      form.append("response_format", "verbose_json");
      form.append("language", language);
      form.append("temperature", "0");

      const res = await fetch(GROQ_TRANSCRIBE_URL, {
        method: "POST",
        headers: { Authorization: `Bearer ${groqKey}` },
        body: form,
        signal: AbortSignal.timeout(120_000),
      });

      if (res.ok) {
        const data = (await res.json()) as {
          text?: string;
          segments?: Array<{ start?: number; end?: number; text?: string }>;
        };
        const segments: WhisperSegment[] = (data.segments ?? [])
          .filter((s) => typeof s.text === "string" && s.text.trim())
          .map((s) => ({
            start: Number(s.start ?? 0),
            end: Number(s.end ?? 0),
            text: String(s.text ?? "").trim(),
          }));
        return { text: (data.text ?? segments.map((s) => s.text).join(" ")).trim(), segments, provider: "groq" };
      }
      console.warn(`[ai] Groq Whisper ${res.status} — bascule Cloudflare (${(await res.text()).slice(0, 120)})`);
    } catch (error) {
      console.warn("[ai] Groq Whisper indisponible — bascule Cloudflare :", error instanceof Error ? error.message : error);
    }
  }

  // --- Bascule Cloudflare Workers AI (@cf/openai/whisper) ---
  const cfUrl = cfWhisperUrl();
  const cfToken = process.env.CLOUDFLARE_API_TOKEN;
  if (!cfUrl || !cfToken) {
    throw new Error(
      "Aucun moteur de transcription disponible. Configurez GROQ_API_KEY (ou CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_API_TOKEN)."
    );
  }

  const res = await fetch(cfUrl, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cfToken}`,
      "Content-Type": mimeType || "application/octet-stream",
    },
    body: new Uint8Array(audio),
    signal: AbortSignal.timeout(120_000),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`Cloudflare Whisper en échec (${res.status}) : ${detail.slice(0, 160)}`);
  }
  const data = (await res.json()) as {
    result?: { text?: string; vtt?: string };
  };
  const text = (data.result?.text ?? "").trim();
  if (!text) throw new Error("La transcription Cloudflare est vide.");
  // @cf/openai/whisper ne renvoie pas de segments fiables : SRT monobloc approximatif
  return { text, segments: [], provider: "cloudflare" };
}

/* ------------------------------------------------------------------ */
/* Sous-titres SRT                                                     */
/* ------------------------------------------------------------------ */

function formatSrtTime(seconds: number): string {
  const ms = Math.round((seconds - Math.floor(seconds)) * 1000);
  const total = Math.floor(seconds);
  const h = String(Math.floor(total / 3600)).padStart(2, "0");
  const m = String(Math.floor((total % 3600) / 60)).padStart(2, "0");
  const s = String(total % 60).padStart(2, "0");
  return `${h}:${m}:${s},${String(ms).padStart(3, "0")}`;
}

/** Construit un fichier .srt : segments Whisper si dispo, sinon découpe heuristique du texte */
export function buildSrt(text: string, segments: WhisperSegment[]): string {
  if (segments.length > 0) {
    return segments
      .map((seg, i) => `${i + 1}\n${formatSrtTime(seg.start)} --> ${formatSrtTime(seg.end)}\n${seg.text}\n`)
      .join("\n");
  }

  // Fallback : découpe du texte brut en sous-titres de ~6 secondes (rythme moyen 2,5 mots/s)
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  for (let i = 0; i < words.length; i += 12) {
    lines.push(words.slice(i, i + 12).join(" "));
  }
  const secondsPerLine = 6;
  return lines
    .map((line, i) => {
      const start = i * secondsPerLine;
      return `${i + 1}\n${formatSrtTime(start)} --> ${formatSrtTime(start + secondsPerLine - 0.5)}\n${line}\n`;
    })
    .join("\n");
}
