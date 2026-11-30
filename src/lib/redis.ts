import "server-only";

/**
 * Cache & Rate Limiting — Upstash Redis (PILIER 3)
 * ================================================
 * 1. Production : Upstash Redis via API REST (compatible Edge & Node, idéal Vercel).
 *    Variables : UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN
 * 2. Fallback local : cache mémoire en Map (TTL respecté) si les variables
 *    Upstash ne sont pas encore renseignées (développement / preview sans Redis).
 *
 * Usage :
 *  - cacheGet/cacheSet : cache des analyses vidéo (TTL 60 min) pour ne pas
 *    solliciter inutilement le Worker Render.
 *  - enforceRateLimit : 10 requêtes / minute / IP sur /api/video/* et /api/ai/*.
 */

import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

export const VIDEO_INFO_CACHE_TTL_SECONDS = 60 * 60; // 1 heure
export const RATE_LIMIT_REQUESTS = 10; // 10 requêtes...
export const RATE_LIMIT_WINDOW_SECONDS = 60; // ...par minute

/* ------------------------------------------------------------------ */
/* Client Redis (Upstash) + fallback mémoire                           */
/* ------------------------------------------------------------------ */

const globalForRedis = globalThis as unknown as {
  upstash: Redis | undefined;
  memoryStore: Map<string, { value: unknown; expiresAt: number }> | undefined;
};

function getMemoryStore(): Map<string, { value: unknown; expiresAt: number }> {
  if (!globalForRedis.memoryStore) {
    globalForRedis.memoryStore = new Map();
  }
  return globalForRedis.memoryStore;
}

function getUpstash(): Redis | null {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  if (!globalForRedis.upstash) {
    globalForRedis.upstash = new Redis({ url, token });
  }
  return globalForRedis.upstash;
}

/** Indique si le cache persistant Upstash est actif (utile pour les logs) */
export function isRedisEnabled(): boolean {
  return Boolean(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN);
}

function purgeExpiredMemory() {
  const store = getMemoryStore();
  const now = Date.now();
  // Une Map > 500 clés est purgée des entrées expirées pour contenir la mémoire
  if (store.size > 500) {
    for (const [key, entry] of store) {
      if (entry.expiresAt <= now) store.delete(key);
    }
  }
}

/** Lit une valeur JSON du cache (Upstash si dispo, sinon mémoire) */
export async function cacheGet<T>(key: string): Promise<T | null> {
  const redis = getUpstash();
  if (redis) {
    try {
      const raw = await redis.get<string>(key);
      if (raw === null || raw === undefined) return null;
      return (typeof raw === "string" ? JSON.parse(raw) : raw) as T;
    } catch (error) {
      console.warn("[redis] cacheGet Upstash indisponible — fallback mémoire :", error instanceof Error ? error.message : error);
    }
  }
  purgeExpiredMemory();
  const entry = getMemoryStore().get(key);
  if (!entry || entry.expiresAt <= Date.now()) {
    if (entry) getMemoryStore().delete(key);
    return null;
  }
  return entry.value as T;
}

/** Écrit une valeur JSON dans le cache avec TTL (secondes) */
export async function cacheSet(key: string, value: unknown, ttlSeconds: number): Promise<void> {
  const redis = getUpstash();
  if (redis) {
    try {
      await redis.set(key, JSON.stringify(value), { ex: ttlSeconds });
      return;
    } catch (error) {
      console.warn("[redis] cacheSet Upstash indisponible — fallback mémoire :", error instanceof Error ? error.message : error);
    }
  }
  purgeExpiredMemory();
  getMemoryStore().set(key, { value, expiresAt: Date.now() + ttlSeconds * 1000 });
}

/* ------------------------------------------------------------------ */
/* Rate limiting : 10 requêtes / minute / IP                           */
/* ------------------------------------------------------------------ */

export interface RateLimitResult {
  success: boolean;
  limit: number;
  remaining: number;
  retryAfterSeconds: number;
}

const globalForRatelimit = globalThis as unknown as {
  ratelimit: Ratelimit | undefined;
  memoryHits: Map<string, { count: number; windowStart: number }> | undefined;
};

function buildRatelimit(redis: Redis): Ratelimit {
  return new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(RATE_LIMIT_REQUESTS, `${RATE_LIMIT_WINDOW_SECONDS} s`),
    prefix: "wd:ratelimit",
    analytics: false,
  });
}

function getMemoryHits(): Map<string, { count: number; windowStart: number }> {
  if (!globalForRatelimit.memoryHits) {
    globalForRatelimit.memoryHits = new Map();
  }
  return globalForRatelimit.memoryHits;
}

/** Fenêtre glissante en mémoire (fallback sans Upstash) */
function memoryRateLimit(identifier: string): RateLimitResult {
  const store = getMemoryHits();
  const now = Date.now();
  const windowMs = RATE_LIMIT_WINDOW_SECONDS * 1000;
  const entry = store.get(identifier);

  if (!entry || now - entry.windowStart >= windowMs) {
    store.set(identifier, { count: 1, windowStart: now });
    return { success: true, limit: RATE_LIMIT_REQUESTS, remaining: RATE_LIMIT_REQUESTS - 1, retryAfterSeconds: 0 };
  }

  if (entry.count >= RATE_LIMIT_REQUESTS) {
    const retryAfterSeconds = Math.max(1, Math.ceil((entry.windowStart + windowMs - now) / 1000));
    return { success: false, limit: RATE_LIMIT_REQUESTS, remaining: 0, retryAfterSeconds };
  }

  entry.count += 1;
  return {
    success: true,
    limit: RATE_LIMIT_REQUESTS,
    remaining: RATE_LIMIT_REQUESTS - entry.count,
    retryAfterSeconds: 0,
  };
}

/**
 * Applique la limite de 10 requêtes / minute par IP.
 * Retourne `success: false` → la route doit répondre 429.
 */
export async function enforceRateLimit(request: Request, bucket: "video" | "ai"): Promise<RateLimitResult> {
  const ip = getClientIp(request);
  const identifier = `${bucket}:${ip}`;

  const redis = getUpstash();
  if (redis) {
    try {
      if (!globalForRatelimit.ratelimit) {
        globalForRatelimit.ratelimit = buildRatelimit(redis);
      }
      const result = await globalForRatelimit.ratelimit.limit(identifier);
      return {
        success: result.success,
        limit: result.limit,
        remaining: result.remaining,
        retryAfterSeconds: result.success ? 0 : Math.max(1, Math.ceil((result.reset - Date.now()) / 1000)),
      };
    } catch (error) {
      console.warn("[redis] Ratelimit Upstash indisponible — fallback mémoire :", error instanceof Error ? error.message : error);
    }
  }
  return memoryRateLimit(identifier);
}

/** Extrait l'IP réelle du client (Vercel / proxies standards / fallback local) */
export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip") ?? request.headers.get("cf-connecting-ip") ?? "127.0.0.1";
}

/** Réponse 429 prête à l'emploi avec message clair en français */
export function tooManyRequestsResponse(result: RateLimitResult): Response {
  return new Response(
    JSON.stringify({
      error: `Trop de requêtes : la limite de ${result.limit} appels par minute est atteinte. Réessayez dans ${result.retryAfterSeconds} seconde(s).`,
    }),
    {
      status: 429,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Retry-After": String(result.retryAfterSeconds),
        "X-RateLimit-Limit": String(result.limit),
        "X-RateLimit-Remaining": String(result.remaining),
      },
    }
  );
}

/* ------------------------------------------------------------------ */
/* Worker Render — client HTTP partagé (PILIER 2)                      */
/* ------------------------------------------------------------------ */

export const WORKER_TIMEOUT_MS = 60_000;

export interface WorkerCallOptions {
  path: string; // "/info", "/download", "/audio-extract", "/update-ytdlp"
  method?: "GET" | "POST";
  body?: unknown;
  timeoutMs?: number;
}

/**
 * Appelle le Worker Render (yt-dlp + ffmpeg) avec le secret partagé.
 * Vercel ne fait que relayer : aucun binaire vidéo n'y est exécuté.
 */
export async function callVideoWorker<T>(options: WorkerCallOptions): Promise<T> {
  const base = process.env.VIDEO_WORKER_URL;
  const key = process.env.WORKER_API_KEY;
  if (!base || !key) {
    throw new Error(
      "Le moteur vidéo n'est pas configuré. Renseignez VIDEO_WORKER_URL et WORKER_API_KEY dans les variables d'environnement."
    );
  }

  const res = await fetch(`${base.replace(/\/$/, "")}${options.path}`, {
    method: options.method ?? "POST",
    headers: {
      "Content-Type": "application/json",
      "x-worker-key": key,
    },
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    signal: AbortSignal.timeout(options.timeoutMs ?? WORKER_TIMEOUT_MS),
    // Next.js : ne jamais mettre en cache un appel worker dynamique
    cache: "no-store",
  });

  const payload = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const detail = typeof payload.error === "string" ? payload.error : `HTTP ${res.status}`;
    throw new Error(detail);
  }
  return payload as T;
}
