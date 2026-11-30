module.exports = [
"[externals]/next/dist/compiled/next-server/app-route-turbo.runtime.dev.js [external] (next/dist/compiled/next-server/app-route-turbo.runtime.dev.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/compiled/next-server/app-route-turbo.runtime.dev.js", () => require("next/dist/compiled/next-server/app-route-turbo.runtime.dev.js"));

module.exports = mod;
}),
"[externals]/next/dist/compiled/@opentelemetry/api [external] (next/dist/compiled/@opentelemetry/api, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/compiled/@opentelemetry/api", () => require("next/dist/compiled/@opentelemetry/api"));

module.exports = mod;
}),
"[externals]/next/dist/compiled/next-server/app-page-turbo.runtime.dev.js [external] (next/dist/compiled/next-server/app-page-turbo.runtime.dev.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/compiled/next-server/app-page-turbo.runtime.dev.js", () => require("next/dist/compiled/next-server/app-page-turbo.runtime.dev.js"));

module.exports = mod;
}),
"[externals]/next/dist/server/app-render/work-unit-async-storage.external.js [external] (next/dist/server/app-render/work-unit-async-storage.external.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/server/app-render/work-unit-async-storage.external.js", () => require("next/dist/server/app-render/work-unit-async-storage.external.js"));

module.exports = mod;
}),
"[externals]/next/dist/server/app-render/work-async-storage.external.js [external] (next/dist/server/app-render/work-async-storage.external.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/server/app-render/work-async-storage.external.js", () => require("next/dist/server/app-render/work-async-storage.external.js"));

module.exports = mod;
}),
"[externals]/next/dist/shared/lib/no-fallback-error.external.js [external] (next/dist/shared/lib/no-fallback-error.external.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/shared/lib/no-fallback-error.external.js", () => require("next/dist/shared/lib/no-fallback-error.external.js"));

module.exports = mod;
}),
"[externals]/next/dist/server/app-render/after-task-async-storage.external.js [external] (next/dist/server/app-render/after-task-async-storage.external.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/server/app-render/after-task-async-storage.external.js", () => require("next/dist/server/app-render/after-task-async-storage.external.js"));

module.exports = mod;
}),
"[externals]/crypto [external] (crypto, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("crypto", () => require("crypto"));

module.exports = mod;
}),
"[externals]/fs [external] (fs, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("fs", () => require("fs"));

module.exports = mod;
}),
"[externals]/path [external] (path, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("path", () => require("path"));

module.exports = mod;
}),
"[project]/src/lib/prisma.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "db",
    ()=>db,
    "prisma",
    ()=>prisma,
    "withDbRetry",
    ()=>withDbRetry
]);
var __TURBOPACK__imported__module__$5b$externals$5d2f$fs__$5b$external$5d$__$28$fs$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/fs [external] (fs, cjs)");
var __TURBOPACK__imported__module__$5b$externals$5d2f$path__$5b$external$5d$__$28$path$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/path [external] (path, cjs)");
var __TURBOPACK__imported__module__$5b$externals$5d2f40$prisma$2f$client__$5b$external$5d$__$2840$prisma$2f$client$2c$__cjs$2c$__$5b$project$5d2f$node_modules$2f40$prisma$2f$client$29$__ = __turbopack_context__.i("[externals]/@prisma/client [external] (@prisma/client, cjs, [project]/node_modules/@prisma/client)");
;
;
;
/**
 * Singleton Prisma Client — Webgiverse Drop (PILIER 4 : Neon Serverless / Vercel)
 * ==============================================================================
 * 1. Évite de multiplier les connexions pendant le hot-reload en développement.
 * 2. Production Neon : DATABASE_URL = connexion poolée (PgBouncer), DIRECT_URL =
 *    connexion directe (migrations). `connection_limit` est injecté
 *    automatiquement pour respecter les limites du plan Neon Serverless.
 * 3. `withDbRetry` réessaie automatiquement les erreurs transitoires Neon
 *    (P1001 connexion fermée, P2024 pool timeout, 5006/5003 cold start).
 */ // Filet de sécurité : charge manuellement le fichier .env si les variables
// ne sont pas déjà présentes (cas PM2 / standalone / moteur externe).
// Si un env hérité obsolète pointe vers SQLite (file:) alors que .env fournit
// une URL PostgreSQL/Neon, la valeur du fichier .env est prioritaire.
function ensureEnvLoaded() {
    let fileUrl = null;
    try {
        const envPath = __TURBOPACK__imported__module__$5b$externals$5d2f$path__$5b$external$5d$__$28$path$2c$__cjs$29$__["default"].join(process.cwd(), ".env");
        if (__TURBOPACK__imported__module__$5b$externals$5d2f$fs__$5b$external$5d$__$28$fs$2c$__cjs$29$__["default"].existsSync(envPath)) {
            for (const line of __TURBOPACK__imported__module__$5b$externals$5d2f$fs__$5b$external$5d$__$28$fs$2c$__cjs$29$__["default"].readFileSync(envPath, "utf8").split("\n")){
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
    } catch  {
    /* environnement déjà configuré ou fichier absent */ }
    // Corrige un env hérité obsolète (ex: cache d'environnement pointant vers SQLite)
    if (fileUrl && !fileUrl.startsWith("file:") && process.env.DATABASE_URL && process.env.DATABASE_URL.startsWith("file:")) {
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
 */ function withNeonConnectionParams(databaseUrl) {
    if (databaseUrl.startsWith("file:")) return databaseUrl;
    try {
        const url = new URL(databaseUrl);
        const params = url.searchParams;
        if (!params.has("connection_limit")) params.set("connection_limit", process.env.DATABASE_CONNECTION_LIMIT ?? "5");
        if (!params.has("pool_timeout")) params.set("pool_timeout", process.env.DATABASE_POOL_TIMEOUT ?? "20");
        // Neon recommande de désactiver les prepared statements derrière PgBouncer
        if (!params.has("pgbouncer")) params.set("pgbouncer", "true");
        return url.toString();
    } catch  {
        return databaseUrl;
    }
}
const globalForPrisma = globalThis;
function createClient() {
    const rawUrl = process.env.DATABASE_URL;
    if (rawUrl && !rawUrl.startsWith("file:")) {
        process.env.DATABASE_URL = withNeonConnectionParams(rawUrl);
    }
    return new __TURBOPACK__imported__module__$5b$externals$5d2f40$prisma$2f$client__$5b$external$5d$__$2840$prisma$2f$client$2c$__cjs$2c$__$5b$project$5d2f$node_modules$2f40$prisma$2f$client$29$__["PrismaClient"]({
        log: ("TURBOPACK compile-time truthy", 1) ? [
            "error",
            "warn"
        ] : "TURBOPACK unreachable"
    });
}
const prisma = (()=>{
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
if ("TURBOPACK compile-time truthy", 1) globalForPrisma.prisma = prisma;
/* ------------------------------------------------------------------ */ /* Résilience Neon Serverless                                          */ /* ------------------------------------------------------------------ */ /** Codes d'erreur Prisma considérés comme transitoires (retry automatique) */ const TRANSIENT_ERROR_CODES = new Set([
    "P1001",
    "P1008",
    "P1017",
    "P2024"
]);
const TRANSIENT_ERROR_MESSAGES = [
    "closed the connection",
    "connection closed",
    "timed out fetching",
    "Engine not started",
    "Cannot reach database"
];
function isTransientDbError(error) {
    if (typeof error === "object" && error !== null && "code" in error) {
        const code = String(error.code);
        if (TRANSIENT_ERROR_CODES.has(code)) return true;
    }
    const message = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
    return TRANSIENT_ERROR_MESSAGES.some((needle)=>message.includes(needle));
}
async function withDbRetry(operation, attempts = 3) {
    let lastError;
    for(let attempt = 1; attempt <= attempts; attempt++){
        try {
            return await operation();
        } catch (error) {
            lastError = error;
            if (attempt === attempts || !isTransientDbError(error)) throw error;
            const delay = 250 * Math.pow(3, attempt - 1);
            console.warn(`[prisma] erreur transitoire Neon (tentative ${attempt}/${attempts}) — nouvelle tentative dans ${delay} ms`);
            await new Promise((resolve)=>setTimeout(resolve, delay));
        }
    }
    throw lastError;
}
const db = prisma;
}),
"[project]/src/lib/auth.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "AUTH_COOKIE",
    ()=>AUTH_COOKIE,
    "clearSessionCookie",
    ()=>clearSessionCookie,
    "getCurrentUser",
    ()=>getCurrentUser,
    "getSession",
    ()=>getSession,
    "sessionPayloadFromUser",
    ()=>sessionPayloadFromUser,
    "setSessionCookie",
    ()=>setSessionCookie,
    "signSessionToken",
    ()=>signSessionToken,
    "verifySessionToken",
    ()=>verifySessionToken
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$server$2d$only$2f$empty$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/server-only/empty.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$jose$2f$dist$2f$webapi$2f$jwt$2f$sign$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/jose/dist/webapi/jwt/sign.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$jose$2f$dist$2f$webapi$2f$jwt$2f$verify$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/jose/dist/webapi/jwt/verify.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$headers$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/headers.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$prisma$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/prisma.ts [app-route] (ecmascript)");
;
;
;
;
const AUTH_COOKIE = "wd_token";
const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 jours
/** Clé de secours utilisée UNIQUEMENT en développement quand JWT_SECRET est absente du .env. */ const DEV_FALLBACK_SECRET = "webgiverse-drop-dev-secret-not-for-production";
function getSecretKey() {
    const secret = process.env.JWT_SECRET;
    if (!secret || secret.length < 16) {
        if ("TURBOPACK compile-time falsy", 0) //TURBOPACK unreachable
        ;
        console.warn("[auth] JWT_SECRET absent ou trop court dans le .env — clé de développement temporaire utilisée. " + "Générez-en une avant la mise en production : node -e \"console.log(require('crypto').randomBytes(64).toString('hex'))\"");
        return new TextEncoder().encode(DEV_FALLBACK_SECRET);
    }
    return new TextEncoder().encode(secret);
}
async function signSessionToken(payload) {
    return new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$jose$2f$dist$2f$webapi$2f$jwt$2f$sign$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["SignJWT"]({
        ...payload
    }).setProtectedHeader({
        alg: "HS256",
        typ: "JWT"
    }).setIssuedAt().setIssuer("webgiverse-drop").setExpirationTime(`${TOKEN_TTL_SECONDS}s`).sign(getSecretKey());
}
async function verifySessionToken(token) {
    try {
        const { payload } = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$jose$2f$dist$2f$webapi$2f$jwt$2f$verify$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["jwtVerify"])(token, getSecretKey(), {
            issuer: "webgiverse-drop"
        });
        if (!payload.userId || !payload.email) return null;
        return {
            userId: payload.userId,
            email: payload.email,
            name: payload.name,
            plan: payload.plan ?? "FREE",
            role: payload.role ?? "USER",
            provider: payload.provider ?? "credentials"
        };
    } catch  {
        return null;
    }
}
async function setSessionCookie(token) {
    const cookieStore = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$headers$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["cookies"])();
    cookieStore.set(AUTH_COOKIE, token, {
        httpOnly: true,
        secure: ("TURBOPACK compile-time value", "development") === "production",
        sameSite: "lax",
        path: "/",
        maxAge: TOKEN_TTL_SECONDS
    });
}
async function clearSessionCookie() {
    const cookieStore = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$headers$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["cookies"])();
    cookieStore.set(AUTH_COOKIE, "", {
        httpOnly: true,
        secure: ("TURBOPACK compile-time value", "development") === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 0
    });
}
async function getSession() {
    const cookieStore = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$headers$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["cookies"])();
    const token = cookieStore.get(AUTH_COOKIE)?.value;
    if (!token) return null;
    return verifySessionToken(token);
}
function sessionPayloadFromUser(user) {
    return {
        userId: user.id,
        email: user.email,
        name: user.name,
        plan: user.plan,
        role: user.role,
        provider: user.provider ?? "credentials"
    };
}
async function getCurrentUser() {
    const session = await getSession();
    if (!session) return null;
    return __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$prisma$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["prisma"].user.findUnique({
        where: {
            id: session.userId
        }
    });
}
}),
"[project]/src/lib/quotas.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "FREE_DAILY_IMAGE_LIMIT",
    ()=>FREE_DAILY_IMAGE_LIMIT,
    "FREE_DAILY_VIDEO_LIMIT",
    ()=>FREE_DAILY_VIDEO_LIMIT,
    "checkAndIncrementQuota",
    ()=>checkAndIncrementQuota,
    "consumeQuota",
    ()=>consumeQuota,
    "quotaErrorMessage",
    ()=>quotaErrorMessage,
    "quotaStatusFor",
    ()=>quotaStatusFor,
    "refreshDailyUsage",
    ()=>refreshDailyUsage
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$server$2d$only$2f$empty$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/server-only/empty.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$prisma$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/prisma.ts [app-route] (ecmascript)");
;
;
const FREE_DAILY_VIDEO_LIMIT = 5;
const FREE_DAILY_IMAGE_LIMIT = 10;
const RESET_INTERVAL_MS = 24 * 60 * 60 * 1000; // 24 heures
async function refreshDailyUsage(user) {
    const elapsed = Date.now() - new Date(user.lastUsageReset).getTime();
    if (elapsed < RESET_INTERVAL_MS) return user;
    return __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$prisma$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["prisma"].user.update({
        where: {
            id: user.id
        },
        data: {
            dailyVideoCount: 0,
            dailyImageCount: 0,
            lastUsageReset: new Date()
        }
    });
}
function quotaStatusFor(user, kind) {
    const unlimited = user.plan !== "FREE";
    const limit = kind === "video" ? FREE_DAILY_VIDEO_LIMIT : FREE_DAILY_IMAGE_LIMIT;
    const used = kind === "video" ? user.dailyVideoCount : user.dailyImageCount;
    const resetInMs = Math.max(0, RESET_INTERVAL_MS - (Date.now() - new Date(user.lastUsageReset).getTime()));
    return {
        unlimited,
        used,
        limit,
        remaining: unlimited ? Number.POSITIVE_INFINITY : Math.max(0, limit - used),
        resetInMs
    };
}
async function consumeQuota(user, kind) {
    const fresh = await refreshDailyUsage(user);
    const status = quotaStatusFor(fresh, kind);
    if (status.unlimited) return {
        allowed: true,
        status
    };
    if (status.remaining <= 0) {
        const resetHours = Math.max(1, Math.ceil(status.resetInMs / (60 * 60 * 1000)));
        return {
            allowed: false,
            message: kind === "video" ? `Limite quotidienne atteinte (${FREE_DAILY_VIDEO_LIMIT} téléchargements vidéo par jour pour le plan Gratuit). Réinitialisation dans ~${resetHours} h — passez au plan Pro pour un accès illimité et la 4K.` : `Limite quotidienne atteinte (${FREE_DAILY_IMAGE_LIMIT} traitements d'images par jour pour le plan Gratuit). Réinitialisation dans ~${resetHours} h — passez au plan Pro pour un traitement illimité.`,
            status
        };
    }
    const data = kind === "video" ? {
        dailyVideoCount: {
            increment: 1
        }
    } : {
        dailyImageCount: {
            increment: 1
        }
    };
    await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$prisma$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["prisma"].user.update({
        where: {
            id: fresh.id
        },
        data
    });
    return {
        allowed: true,
        status: {
            ...status,
            used: status.used + 1
        }
    };
}
async function checkAndIncrementQuota(userId, kind) {
    const user = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$prisma$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["prisma"].user.findUnique({
        where: {
            id: userId
        }
    });
    if (!user) return {
        allowed: false,
        message: "Utilisateur introuvable."
    };
    const result = await consumeQuota(user, kind);
    return {
        allowed: result.allowed,
        message: result.message,
        status: result.status
    };
}
function quotaErrorMessage(error) {
    console.error("[quotas]", error);
    return "Erreur de gestion des quotas — réessayez dans quelques instants.";
}
}),
"[externals]/net [external] (net, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("net", () => require("net"));

module.exports = mod;
}),
"[externals]/os [external] (os, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("os", () => require("os"));

module.exports = mod;
}),
"[project]/src/lib/security.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "TEMP_DIR",
    ()=>TEMP_DIR,
    "UnsafeUrlError",
    ()=>UnsafeUrlError,
    "assertSafePublicUrl",
    ()=>assertSafePublicUrl,
    "cleanupOldTempFiles",
    ()=>cleanupOldTempFiles,
    "createTempWorkspace",
    ()=>createTempWorkspace,
    "isSafePublicUrl",
    ()=>isSafePublicUrl,
    "validateSafeExternalUrl",
    ()=>validateSafeExternalUrl
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$server$2d$only$2f$empty$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/server-only/empty.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$externals$5d2f$net__$5b$external$5d$__$28$net$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/net [external] (net, cjs)");
var __TURBOPACK__imported__module__$5b$externals$5d2f$fs__$5b$external$5d$__$28$fs$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/fs [external] (fs, cjs)");
var __TURBOPACK__imported__module__$5b$externals$5d2f$path__$5b$external$5d$__$28$path$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/path [external] (path, cjs)");
var __TURBOPACK__imported__module__$5b$externals$5d2f$os__$5b$external$5d$__$28$os$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/os [external] (os, cjs)");
;
;
;
;
;
/**
 * Sécurité réseau Webgiverse Drop
 * ===============================
 * 1. assertSafePublicUrl : protection anti-SSRF pour toute URL soumise au
 *    serveur (routes vidéo /api/video/*, outil HTML en IMAGE, transcriptions).
 *    Bloque localhost, les hôtes .local, les IP privées / link-local / CGNAT,
 *    les credentials inline et les ports non standard.
 * 2. cleanupOldTempFiles : suppression des fichiers temporaires de plus de
 *    10 minutes dans le dossier dédié de os.tmpdir().
 */ const TMP_DIR_NAME = "webgiverse-drop";
const TEMP_DIR = __TURBOPACK__imported__module__$5b$externals$5d2f$path__$5b$external$5d$__$28$path$2c$__cjs$29$__["default"].join(__TURBOPACK__imported__module__$5b$externals$5d2f$os__$5b$external$5d$__$28$os$2c$__cjs$29$__["default"].tmpdir(), TMP_DIR_NAME);
const TEMP_MAX_AGE_MS = 10 * 60 * 1000; // 10 minutes
class UnsafeUrlError extends Error {
    constructor(message){
        super(message);
        this.name = "UnsafeUrlError";
    }
}
function ipv4ToBytes(ip) {
    const parts = ip.split(".");
    if (parts.length !== 4) return null;
    const bytes = [];
    for (const part of parts){
        const n = Number(part);
        if (!Number.isInteger(n) || n < 0 || n > 255) return null;
        bytes.push(n);
    }
    return bytes;
}
/** Détecte une IPv4 (ou IPv4-encapsulée) dans une plage privée / réservée */ function isPrivateIPv4(ip) {
    const bytes = ipv4ToBytes(ip);
    if (!bytes) return false;
    const [a, b] = bytes;
    if (a === 0) return true; // 0.0.0.0/8 — « this network »
    if (a === 10) return true; // 10.0.0.0/8 — privé
    if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 — CGNAT
    if (a === 127) return true; // 127.0.0.0/8 — localhost
    if (a === 169 && b === 254) return true; // 169.254.0.0/16 — link-local
    if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12 — privé
    if (a === 192 && b === 168) return true; // 192.168.0.0/16 — privé
    if (a === 192 && b === 0) return true; // 192.0.0.0/24 + 192.0.2.0/24 (TEST-NET)
    if (a === 198 && (b === 18 || b === 19)) return true; // 198.18.0.0/15 — benchmark
    if (a >= 224) return true; // multicast + réservé (224-255)
    return false;
}
/** Résout un hôte et vérifie TOUTES les adresses obtenues (DNS rebinding inclus) */ async function resolveHostSafely(hostname) {
    // net.DefaultResolver n'existe pas en Edge ; cette lib n'est importée que côté Node.
    const { promisify } = await __turbopack_context__.A("[externals]/util [external] (util, cjs, async loader)");
    const dns = await __turbopack_context__.A("[externals]/dns [external] (dns, cjs, async loader)");
    const lookup = promisify(dns.lookup);
    // Hôtes littéraux : validation directe
    if (__TURBOPACK__imported__module__$5b$externals$5d2f$net__$5b$external$5d$__$28$net$2c$__cjs$29$__["default"].isIP(hostname)) {
        if (hostname.includes(":")) {
            const lower = hostname.toLowerCase();
            if (lower === "::1" || lower === "::" || lower.startsWith("fc") || lower.startsWith("fd") || // unique local fc00::/7
            lower.startsWith("fe80") || // link-local
            lower.startsWith("::ffff:127.") || lower.startsWith("::ffff:10.") || lower.startsWith("::ffff:192.168.") || lower.startsWith("::ffff:169.254.") || /^::ffff:(127|10|172|192|169|0)/.test(lower)) {
                return false;
            }
            return true;
        }
        return !isPrivateIPv4(hostname);
    }
    try {
        const addresses = await lookup(hostname, {
            all: true,
            verbatim: true
        });
        if (addresses.length === 0) return false;
        for (const addr of addresses){
            if (addr.family === 4 && isPrivateIPv4(addr.address)) return false;
            if (addr.family === 6) {
                const lower = addr.address.toLowerCase();
                if (lower === "::1" || lower === "::" || lower.startsWith("fc") || lower.startsWith("fd") || lower.startsWith("fe80")) {
                    return false;
                }
            }
        }
        return true;
    } catch  {
        return false; // hôte introuvable : on refuse
    }
}
async function assertSafePublicUrl(rawUrl, allowedPorts = [
    80,
    443
]) {
    let url;
    try {
        url = new URL(rawUrl.trim());
    } catch  {
        throw new UnsafeUrlError("URL malformée.");
    }
    if (url.protocol !== "http:" && url.protocol !== "https:") {
        throw new UnsafeUrlError("Seuls les protocoles http et https sont autorisés.");
    }
    if (url.username || url.password) {
        throw new UnsafeUrlError("Les identifiants inline dans l'URL ne sont pas autorisés.");
    }
    const hostname = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
    const blockedHosts = [
        "localhost",
        "localhost.localdomain",
        "broadcasthost",
        "ip6-localhost",
        "ip6-loopback"
    ];
    if (blockedHosts.includes(hostname) || hostname.endsWith(".localhost") || hostname.endsWith(".local") || hostname.endsWith(".internal")) {
        throw new UnsafeUrlError("Les adresses locales sont interdites.");
    }
    const port = url.port ? Number(url.port) : url.protocol === "https:" ? 443 : 80;
    if (!allowedPorts.includes(port)) {
        throw new UnsafeUrlError("Ce port réseau n'est pas autorisé.");
    }
    if (__TURBOPACK__imported__module__$5b$externals$5d2f$net__$5b$external$5d$__$28$net$2c$__cjs$29$__["default"].isIP(hostname)) {
        if (!await resolveHostSafely(hostname)) {
            throw new UnsafeUrlError("Adresse IP interdite (réseau privé ou local détecté).");
        }
    } else {
        // Anti DNS-rebinding : la résolution est revérifiée avant chaque fetch applicatif
        if (!await resolveHostSafely(hostname)) {
            throw new UnsafeUrlError("Impossible de résoudre cet hôte en adresse IP publique valide.");
        }
    }
    return url;
}
async function isSafePublicUrl(rawUrl) {
    try {
        await assertSafePublicUrl(rawUrl);
        return {
            ok: true
        };
    } catch (error) {
        return {
            ok: false,
            error: error instanceof Error ? error.message : "URL interdite."
        };
    }
}
const validateSafeExternalUrl = assertSafePublicUrl;
function cleanupOldTempFiles() {
    try {
        if (!__TURBOPACK__imported__module__$5b$externals$5d2f$fs__$5b$external$5d$__$28$fs$2c$__cjs$29$__["default"].existsSync(TEMP_DIR)) return 0;
        const now = Date.now();
        let removed = 0;
        for (const entry of __TURBOPACK__imported__module__$5b$externals$5d2f$fs__$5b$external$5d$__$28$fs$2c$__cjs$29$__["default"].readdirSync(TEMP_DIR, {
            withFileTypes: true
        })){
            const full = __TURBOPACK__imported__module__$5b$externals$5d2f$path__$5b$external$5d$__$28$path$2c$__cjs$29$__["default"].join(TEMP_DIR, entry.name);
            try {
                const stat = __TURBOPACK__imported__module__$5b$externals$5d2f$fs__$5b$external$5d$__$28$fs$2c$__cjs$29$__["default"].statSync(full);
                if (now - stat.mtimeMs > TEMP_MAX_AGE_MS) {
                    __TURBOPACK__imported__module__$5b$externals$5d2f$fs__$5b$external$5d$__$28$fs$2c$__cjs$29$__["default"].rmSync(full, {
                        recursive: true,
                        force: true
                    });
                    removed += 1;
                }
            } catch  {
            /* fichier déjà disparu : ignorer */ }
        }
        if (removed > 0) console.log(`[security] ${removed} fichier(s) temporaire(s) expiré(s) supprimé(s)`);
        return removed;
    } catch  {
        return 0;
    }
}
function createTempWorkspace(prefix = "job") {
    __TURBOPACK__imported__module__$5b$externals$5d2f$fs__$5b$external$5d$__$28$fs$2c$__cjs$29$__["default"].mkdirSync(TEMP_DIR, {
        recursive: true
    });
    const dir = __TURBOPACK__imported__module__$5b$externals$5d2f$path__$5b$external$5d$__$28$path$2c$__cjs$29$__["default"].join(TEMP_DIR, `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
    __TURBOPACK__imported__module__$5b$externals$5d2f$fs__$5b$external$5d$__$28$fs$2c$__cjs$29$__["default"].mkdirSync(dir, {
        recursive: true
    });
    return dir;
}
}),
"[project]/src/lib/tools.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "IMAGE_TOOLS",
    ()=>IMAGE_TOOLS,
    "TOOL_CATEGORIES",
    ()=>TOOL_CATEGORIES,
    "VIDEO_PLATFORMS",
    ()=>VIDEO_PLATFORMS,
    "detectPlatform",
    ()=>detectPlatform,
    "getTool",
    ()=>getTool,
    "getToolsByCategory",
    ()=>getToolsByCategory
]);
const TOOL_CATEGORIES = [
    {
        id: "optimiser",
        label: "Optimiser",
        description: "Allégez et améliorez vos images sans perte visible"
    },
    {
        id: "creer",
        label: "Créer",
        description: "Éditeur photos, mèmes et captures de pages web"
    },
    {
        id: "modifier",
        label: "Modifier",
        description: "Recadrer, pivoter et appliquer un filigrane"
    },
    {
        id: "convertir",
        label: "Convertir",
        description: "Conversions JPG dans tous les sens et GIF animé"
    },
    {
        id: "securite",
        label: "Sécurité",
        description: "Détourage et anonymisation des visages / zones sensibles"
    }
];
const IMAGE_TOOLS = [
    {
        slug: "compress-image",
        name: "Compresser IMAGE",
        shortDesc: "Réduisez le poids de vos JPG, PNG, SVG et GIF sans perte visuelle visible.",
        category: "optimiser",
        batch: true,
        icon: "IconArrowsMinimize"
    },
    {
        slug: "resize-image",
        name: "Redimensionner IMAGE",
        shortDesc: "Modifiez les dimensions en pixels ou en pourcentage, avec verrouillage des proportions.",
        category: "optimiser",
        batch: true,
        icon: "IconResize"
    },
    {
        slug: "upscale-image",
        name: "Améliorer l'image (Upscaler)",
        shortDesc: "Agrandissez la résolution x2 ou x4 en préservant la netteté des contours.",
        category: "optimiser",
        batch: true,
        icon: "IconArrowsDiagonal"
    },
    {
        slug: "edit-photo",
        name: "Éditeur de photos",
        shortDesc: "Canvas interactif : texte, filtres de couleur, cadres, formes et autocollants.",
        category: "creer",
        batch: false,
        icon: "IconPhotoEdit"
    },
    {
        slug: "meme-generator",
        name: "Générateur de Mèmes",
        shortDesc: "Texte supérieur/inférieur style Impact avec contour, sur votre image ou un modèle.",
        category: "creer",
        batch: false,
        icon: "IconMoodSmile"
    },
    {
        slug: "html-to-image",
        name: "HTML en IMAGE",
        shortDesc: "Collez du code HTML ou une URL de page web et exportez le rendu en JPG, PNG ou SVG.",
        category: "creer",
        batch: false,
        icon: "IconCode"
    },
    {
        slug: "crop-image",
        name: "Recadrer IMAGE",
        shortDesc: "Recadrage interactif à la souris : 1:1, 16:9, 4:5 Instagram, 9:16 Story ou pixels manuels.",
        category: "modifier",
        batch: true,
        icon: "IconCrop"
    },
    {
        slug: "rotate-image",
        name: "Faire pivoter IMAGE",
        shortDesc: "Rotation 90°, 180°, 270°, miroir H/V et filtre intelligent paysage/portrait.",
        category: "modifier",
        batch: true,
        icon: "IconRotate"
    },
    {
        slug: "watermark-image",
        name: "Ajouter un filigrane",
        shortDesc: "Filigrane texte ou logo par lot : police, opacité, rotation et grille de position 3x3.",
        category: "modifier",
        batch: true,
        icon: "IconShieldLock"
    },
    {
        slug: "convert-to-jpg",
        name: "Convertir en JPG",
        shortDesc: "PNG, GIF, TIF, SVG, WEBP, AVIF → JPG universel, traitement par lot.",
        category: "convertir",
        batch: true,
        icon: "IconFileDescription"
    },
    {
        slug: "convert-from-jpg",
        name: "Convertir depuis JPG",
        shortDesc: "JPG → PNG ou GIF, avec mode Créateur de GIF animé à partir de plusieurs images.",
        category: "convertir",
        batch: true,
        icon: "IconFileZip"
    },
    {
        slug: "remove-background",
        name: "Supprimer l'arrière-plan",
        shortDesc: "Détection automatique du fond par analyse des couleurs de bord → PNG transparent.",
        category: "securite",
        batch: true,
        icon: "IconEraser"
    },
    {
        slug: "blur-face",
        name: "Flouter visage / zone",
        shortDesc: "Flou gaussien ou pixellisation sur les visages, plaques et données privées (sélection rectangle).",
        category: "securite",
        batch: true,
        icon: "IconEyeOff"
    }
];
function getTool(slug) {
    return IMAGE_TOOLS.find((t)=>t.slug === slug);
}
function getToolsByCategory(category) {
    return IMAGE_TOOLS.filter((t)=>t.category === category);
}
const VIDEO_PLATFORMS = [
    {
        id: "youtube",
        name: "YouTube",
        color: "#FF0000",
        domains: [
            "youtube.com",
            "youtu.be"
        ]
    },
    {
        id: "tiktok",
        name: "TikTok",
        color: "#010101",
        domains: [
            "tiktok.com",
            "vm.tiktok.com"
        ]
    },
    {
        id: "instagram",
        name: "Instagram",
        color: "#E1306C",
        domains: [
            "instagram.com",
            "instagr.am"
        ]
    },
    {
        id: "facebook",
        name: "Facebook",
        color: "#1877F2",
        domains: [
            "facebook.com",
            "fb.watch",
            "fb.com"
        ]
    },
    {
        id: "twitter",
        name: "X / Twitter",
        color: "#0F172A",
        domains: [
            "twitter.com",
            "x.com",
            "t.co"
        ]
    },
    {
        id: "pinterest",
        name: "Pinterest",
        color: "#BD081C",
        domains: [
            "pinterest.com",
            "pin.it"
        ]
    },
    {
        id: "reddit",
        name: "Reddit",
        color: "#FF4500",
        domains: [
            "reddit.com",
            "redd.it"
        ]
    }
];
function detectPlatform(url) {
    let host;
    try {
        const parsed = new URL(url);
        if (!/^https?:$/.test(parsed.protocol)) return null;
        host = parsed.hostname.toLowerCase().replace(/^www\./, "");
    } catch  {
        return null;
    }
    for (const p of VIDEO_PLATFORMS){
        if (p.domains.some((d)=>host === d || host.endsWith("." + d))) return p.id;
    }
    return null;
}
}),
"[externals]/node:crypto [external] (node:crypto, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("node:crypto", () => require("node:crypto"));

module.exports = mod;
}),
"[project]/src/lib/redis.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "RATE_LIMIT_REQUESTS",
    ()=>RATE_LIMIT_REQUESTS,
    "RATE_LIMIT_WINDOW_SECONDS",
    ()=>RATE_LIMIT_WINDOW_SECONDS,
    "VIDEO_INFO_CACHE_TTL_SECONDS",
    ()=>VIDEO_INFO_CACHE_TTL_SECONDS,
    "WORKER_TIMEOUT_MS",
    ()=>WORKER_TIMEOUT_MS,
    "cacheGet",
    ()=>cacheGet,
    "cacheSet",
    ()=>cacheSet,
    "callVideoWorker",
    ()=>callVideoWorker,
    "enforceRateLimit",
    ()=>enforceRateLimit,
    "getClientIp",
    ()=>getClientIp,
    "isRedisEnabled",
    ()=>isRedisEnabled,
    "tooManyRequestsResponse",
    ()=>tooManyRequestsResponse
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$server$2d$only$2f$empty$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/server-only/empty.js [app-route] (ecmascript)");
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
 */ var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$upstash$2f$ratelimit$2f$dist$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/@upstash/ratelimit/dist/index.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$upstash$2f$redis$2f$nodejs$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/node_modules/@upstash/redis/nodejs.mjs [app-route] (ecmascript) <locals>");
;
;
;
const VIDEO_INFO_CACHE_TTL_SECONDS = 60 * 60; // 1 heure
const RATE_LIMIT_REQUESTS = 10; // 10 requêtes...
const RATE_LIMIT_WINDOW_SECONDS = 60; // ...par minute
/* ------------------------------------------------------------------ */ /* Client Redis (Upstash) + fallback mémoire                           */ /* ------------------------------------------------------------------ */ const globalForRedis = globalThis;
function getMemoryStore() {
    if (!globalForRedis.memoryStore) {
        globalForRedis.memoryStore = new Map();
    }
    return globalForRedis.memoryStore;
}
function getUpstash() {
    const url = process.env.UPSTASH_REDIS_REST_URL;
    const token = process.env.UPSTASH_REDIS_REST_TOKEN;
    if (!url || !token) return null;
    if (!globalForRedis.upstash) {
        globalForRedis.upstash = new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$upstash$2f$redis$2f$nodejs$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__["Redis"]({
            url,
            token
        });
    }
    return globalForRedis.upstash;
}
function isRedisEnabled() {
    return Boolean(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN);
}
function purgeExpiredMemory() {
    const store = getMemoryStore();
    const now = Date.now();
    // Une Map > 500 clés est purgée des entrées expirées pour contenir la mémoire
    if (store.size > 500) {
        for (const [key, entry] of store){
            if (entry.expiresAt <= now) store.delete(key);
        }
    }
}
async function cacheGet(key) {
    const redis = getUpstash();
    if (redis) {
        try {
            const raw = await redis.get(key);
            if (raw === null || raw === undefined) return null;
            return typeof raw === "string" ? JSON.parse(raw) : raw;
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
    return entry.value;
}
async function cacheSet(key, value, ttlSeconds) {
    const redis = getUpstash();
    if (redis) {
        try {
            await redis.set(key, JSON.stringify(value), {
                ex: ttlSeconds
            });
            return;
        } catch (error) {
            console.warn("[redis] cacheSet Upstash indisponible — fallback mémoire :", error instanceof Error ? error.message : error);
        }
    }
    purgeExpiredMemory();
    getMemoryStore().set(key, {
        value,
        expiresAt: Date.now() + ttlSeconds * 1000
    });
}
const globalForRatelimit = globalThis;
function buildRatelimit(redis) {
    return new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$upstash$2f$ratelimit$2f$dist$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["Ratelimit"]({
        redis,
        limiter: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$upstash$2f$ratelimit$2f$dist$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["Ratelimit"].slidingWindow(RATE_LIMIT_REQUESTS, `${RATE_LIMIT_WINDOW_SECONDS} s`),
        prefix: "wd:ratelimit",
        analytics: false
    });
}
function getMemoryHits() {
    if (!globalForRatelimit.memoryHits) {
        globalForRatelimit.memoryHits = new Map();
    }
    return globalForRatelimit.memoryHits;
}
/** Fenêtre glissante en mémoire (fallback sans Upstash) */ function memoryRateLimit(identifier) {
    const store = getMemoryHits();
    const now = Date.now();
    const windowMs = RATE_LIMIT_WINDOW_SECONDS * 1000;
    const entry = store.get(identifier);
    if (!entry || now - entry.windowStart >= windowMs) {
        store.set(identifier, {
            count: 1,
            windowStart: now
        });
        return {
            success: true,
            limit: RATE_LIMIT_REQUESTS,
            remaining: RATE_LIMIT_REQUESTS - 1,
            retryAfterSeconds: 0
        };
    }
    if (entry.count >= RATE_LIMIT_REQUESTS) {
        const retryAfterSeconds = Math.max(1, Math.ceil((entry.windowStart + windowMs - now) / 1000));
        return {
            success: false,
            limit: RATE_LIMIT_REQUESTS,
            remaining: 0,
            retryAfterSeconds
        };
    }
    entry.count += 1;
    return {
        success: true,
        limit: RATE_LIMIT_REQUESTS,
        remaining: RATE_LIMIT_REQUESTS - entry.count,
        retryAfterSeconds: 0
    };
}
async function enforceRateLimit(request, bucket) {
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
                retryAfterSeconds: result.success ? 0 : Math.max(1, Math.ceil((result.reset - Date.now()) / 1000))
            };
        } catch (error) {
            console.warn("[redis] Ratelimit Upstash indisponible — fallback mémoire :", error instanceof Error ? error.message : error);
        }
    }
    return memoryRateLimit(identifier);
}
function getClientIp(request) {
    const forwarded = request.headers.get("x-forwarded-for");
    if (forwarded) return forwarded.split(",")[0].trim();
    return request.headers.get("x-real-ip") ?? request.headers.get("cf-connecting-ip") ?? "127.0.0.1";
}
function tooManyRequestsResponse(result) {
    return new Response(JSON.stringify({
        error: `Trop de requêtes : la limite de ${result.limit} appels par minute est atteinte. Réessayez dans ${result.retryAfterSeconds} seconde(s).`
    }), {
        status: 429,
        headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Retry-After": String(result.retryAfterSeconds),
            "X-RateLimit-Limit": String(result.limit),
            "X-RateLimit-Remaining": String(result.remaining)
        }
    });
}
const WORKER_TIMEOUT_MS = 60_000;
async function callVideoWorker(options) {
    const base = process.env.VIDEO_WORKER_URL;
    const key = process.env.WORKER_API_KEY;
    if (!base || !key) {
        throw new Error("Le moteur vidéo n'est pas configuré. Renseignez VIDEO_WORKER_URL et WORKER_API_KEY dans les variables d'environnement.");
    }
    const res = await fetch(`${base.replace(/\/$/, "")}${options.path}`, {
        method: options.method ?? "POST",
        headers: {
            "Content-Type": "application/json",
            "x-worker-key": key
        },
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
        signal: AbortSignal.timeout(options.timeoutMs ?? WORKER_TIMEOUT_MS),
        // Next.js : ne jamais mettre en cache un appel worker dynamique
        cache: "no-store"
    });
    const payload = await res.json().catch(()=>({}));
    if (!res.ok) {
        const detail = typeof payload.error === "string" ? payload.error : `HTTP ${res.status}`;
        throw new Error(detail);
    }
    return payload;
}
}),
"[project]/src/app/api/video/info/route.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "POST",
    ()=>POST,
    "runtime",
    ()=>runtime
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/server.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v4$2f$classic$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__ = __turbopack_context__.i("[project]/node_modules/zod/v4/classic/external.js [app-route] (ecmascript) <export * as z>");
var __TURBOPACK__imported__module__$5b$externals$5d2f$crypto__$5b$external$5d$__$28$crypto$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/crypto [external] (crypto, cjs)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/auth.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$prisma$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/prisma.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$quotas$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/quotas.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$security$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/security.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tools$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/tools.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$redis$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/redis.ts [app-route] (ecmascript)");
;
;
;
;
;
;
;
;
;
const runtime = "nodejs";
const infoSchema = __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v4$2f$classic$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].object({
    url: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v4$2f$classic$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].string().url("Veuillez saisir une URL valide")
});
async function POST(request) {
    // 1. Protection anti-abus
    const rate = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$redis$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["enforceRateLimit"])(request, "video");
    if (!rate.success) return (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$redis$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["tooManyRequestsResponse"])(rate);
    // 2. Authentification + disponibilité du quota
    const session = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getSession"])();
    if (!session) return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
        error: "Non authentifié"
    }, {
        status: 401
    });
    const parsed = infoSchema.safeParse(await request.json().catch(()=>({})));
    if (!parsed.success) {
        return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            error: parsed.error.issues[0]?.message ?? "URL invalide"
        }, {
            status: 400
        });
    }
    const url = parsed.data.url.trim();
    // 3. Anti-SSRF
    try {
        await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$security$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["validateSafeExternalUrl"])(url);
    } catch (error) {
        const message = error instanceof __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$security$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["UnsafeUrlError"] ? error.message : "URL interdite.";
        return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            error: message
        }, {
            status: 400
        });
    }
    const platform = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tools$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["detectPlatform"])(url) ?? "generic";
    const cacheKey = `wd:video:info:${(0, __TURBOPACK__imported__module__$5b$externals$5d2f$crypto__$5b$external$5d$__$28$crypto$2c$__cjs$29$__["createHash"])("sha256").update(url).digest("hex")}`;
    // 4. Cache Redis : résultat identique pendant 60 minutes, zéro coût worker
    const cached = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$redis$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["cacheGet"])(cacheKey);
    if (cached?.formats?.length) {
        return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            ...buildResponse(platform, cached),
            cached: true
        });
    }
    // 5. Quota quotidien (consommé uniquement lors d'une vraie analyse worker)
    try {
        const user = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$prisma$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["prisma"].user.findUnique({
            where: {
                id: session.userId
            }
        });
        if (!user) return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            error: "Utilisateur introuvable"
        }, {
            status: 401
        });
        const fresh = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$quotas$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["refreshDailyUsage"])(user);
        const status = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$quotas$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["quotaStatusFor"])(fresh, "video");
        if (!status.unlimited && status.remaining <= 0) {
            const resetHours = Math.max(1, Math.ceil(status.resetInMs / (60 * 60 * 1000)));
            return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                error: `Limite quotidienne atteinte (${__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$quotas$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["FREE_DAILY_VIDEO_LIMIT"]} vidéos par jour pour le plan Gratuit). Réinitialisation dans ~${resetHours} h — passez au plan Pro pour un accès illimité et la 4K.`,
                upgrade: true
            }, {
                status: 429
            });
        }
        const consumed = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$quotas$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["checkAndIncrementQuota"])(session.userId, "video");
        if (!consumed.allowed) {
            return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                error: consumed.message ?? "Quota atteint",
                upgrade: true
            }, {
                status: 429
            });
        }
    } catch (error) {
        console.error("[video/info] quota:", error);
        return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            error: "Erreur de gestion des quotas — réessayez dans quelques instants."
        }, {
            status: 500
        });
    }
    // 6. Délégation au Worker Render
    try {
        const info = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$redis$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["callVideoWorker"])({
            path: "/info",
            body: {
                url
            },
            timeoutMs: 90_000
        });
        if (!info.formats?.length) {
            throw new Error("Aucune vidéo téléchargeable détectée sur ce lien.");
        }
        await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$redis$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["cacheSet"])(cacheKey, info, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$redis$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["VIDEO_INFO_CACHE_TTL_SECONDS"]);
        return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json(buildResponse(platform, info));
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
        return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            error: message
        }, {
            status: 502
        });
    }
}
function buildResponse(platform, info) {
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
        formats: (info.formats ?? []).map((f)=>({
                ...f,
                noWatermark: f.noWatermark ?? true
            })),
        thumbnailOptions: [
            {
                id: "thumbnail-max",
                label: "Miniature JPG · résolution maximale",
                ext: "jpg"
            }
        ]
    };
}
}),
];

//# sourceMappingURL=%5Broot-of-the-server%5D__76ad4bce._.js.map