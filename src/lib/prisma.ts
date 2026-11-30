import fs from "fs";
import path from "path";
import { PrismaClient } from "@prisma/client";

/**
 * Singleton Prisma Client — Webgiverse Drop (PILIER 4 : Neon Serverless / Vercel)
 * ==============================================================================
 * 1. Évite de multiplier les connexions pendant le hot-reload en développement.
 * 2. Production Neon : DATABASE_URL = connexion poolée (PgBouncer), DIRECT_URL =
 *    connexion directe (migrations). `connection_limit` est injecté
 *    automatiquement pour respecter les limites du plan Neon Serverless.
 * 3. `withDbRetry` réessaie automatiquement les erreurs transitoires Neon
 *    (P1001 connexion fermée, P2024 pool timeout, 5006/5003 cold start).
 */

// Filet de sécurité : charge manuellement le fichier .env si les variables
// ne sont pas déjà présentes (cas PM2 / standalone / moteur externe).
// Si un env hérité obsolète pointe vers SQLite (file:) alors que .env fournit
// une URL PostgreSQL/Neon, la valeur du fichier .env est prioritaire.
function ensureEnvLoaded() {
  let fileUrl: string | null = null;
  try {
    const envPath = path.join(process.cwd(), ".env");
    if (fs.existsSync(envPath)) {
      for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
        const match = /^\s*([A-Za-z0-9_]+)\s*=\s*"([^"]*)"|^\s*([A-Za-z0-9_]+)\s*=\s*([^#\n]*)/.exec(line);
        if (match) {
          const key = match[1] ?? match[3];
          const value = (match[2] ?? match[4] ?? "").trim();
          if (key && value) {
            if (key === "DATABASE_URL") fileUrl = value;
            if (process.env[key] === undefined) {
              process.env[key] = value;
            }
          }
        }
      }
    }
  } catch {
    /* environnement déjà configuré ou fichier absent */
  }
  // Corrige un env hérité obsolète (ex: cache d'environnement pointant vers SQLite)
  if (
    fileUrl &&
    !fileUrl.startsWith("file:") &&
    process.env.DATABASE_URL &&
    process.env.DATABASE_URL.startsWith("file:")
  ) {
    process.env.DATABASE_URL = fileUrl;
    const directMatch = fileUrl;
    if (process.env.DIRECT_URL?.startsWith("file:")) {
      process.env.DIRECT_URL = directMatch;
    }
  }
  const databaseUrl = process.env.DATABASE_URL;
  return typeof databaseUrl === "string" && !databaseUrl.startsWith("file:");
}

/**
 * Injecte `connection_limit` + `pool_timeout` dans l'URL poolée Neon si absents.
 * En serverless (Vercel), chaque instance lambda ouvre ses propres connexions :
 * une limite basse (5) évite l'erreur Neon « too many connections » sous charge.
 */
function withNeonConnectionParams(databaseUrl: string): string {
  if (databaseUrl.startsWith("file:")) return databaseUrl;
  try {
    const url = new URL(databaseUrl);
    const params = url.searchParams;
    if (!params.has("connection_limit")) params.set("connection_limit", process.env.DATABASE_CONNECTION_LIMIT ?? "5");
    if (!params.has("pool_timeout")) params.set("pool_timeout", process.env.DATABASE_POOL_TIMEOUT ?? "20");
    // Neon recommande de désactiver les prepared statements derrière PgBouncer
    if (!params.has("pgbouncer")) params.set("pgbouncer", "true");
    return url.toString();
  } catch {
    return databaseUrl;
  }
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  prismaEnvValid: boolean | undefined;
};

function createClient(): PrismaClient {
  const rawUrl = process.env.DATABASE_URL;
  if (rawUrl && !rawUrl.startsWith("file:")) {
    process.env.DATABASE_URL = withNeonConnectionParams(rawUrl);
  }
  return new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
}

export const prisma: PrismaClient = (() => {
  const envOk = ensureEnvLoaded();
  // Ne réutilise le singleton que si l'environnement était valide à sa création
  if (envOk && globalForPrisma.prismaEnvValid && globalForPrisma.prisma) {
    return globalForPrisma.prisma;
  }
  const client = createClient();
  if (envOk) {
    globalForPrisma.prisma = client;
    globalForPrisma.prismaEnvValid = true;
  }
  return client;
})();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

/* ------------------------------------------------------------------ */
/* Résilience Neon Serverless                                          */
/* ------------------------------------------------------------------ */

/** Codes d'erreur Prisma considérés comme transitoires (retry automatique) */
const TRANSIENT_ERROR_CODES = new Set(["P1001", "P1008", "P1017", "P2024"]);
const TRANSIENT_ERROR_MESSAGES = [
  "closed the connection",
  "connection closed",
  "timed out fetching",
  "Engine not started",
  "Cannot reach database",
];

function isTransientDbError(error: unknown): boolean {
  if (typeof error === "object" && error !== null && "code" in error) {
    const code = String((error as { code?: unknown }).code);
    if (TRANSIENT_ERROR_CODES.has(code)) return true;
  }
  const message = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  return TRANSIENT_ERROR_MESSAGES.some((needle) => message.includes(needle));
}

/**
 * Exécute une opération Prisma avec retry automatique sur les erreurs
 * transitoires Neon (cold start, pool timeout, connexion fermée par
 * PgBouncer). Exponential backoff : 250 ms puis 750 ms (3 tentatives).
 *
 * Exemple : `const user = await withDbRetry(() => prisma.user.findUnique(...));`
 */
export async function withDbRetry<T>(operation: () => Promise<T>, attempts = 3): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      if (attempt === attempts || !isTransientDbError(error)) throw error;
      const delay = 250 * Math.pow(3, attempt - 1);
      console.warn(`[prisma] erreur transitoire Neon (tentative ${attempt}/${attempts}) — nouvelle tentative dans ${delay} ms`);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
  throw lastError;
}

// Alias de compatibilité
export const db = prisma;
