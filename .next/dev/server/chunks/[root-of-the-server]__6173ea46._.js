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
"[project]/src/lib/plans.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/**
 * Plans tarifaires Webgiverse Drop + intégration Chariow
 * ------------------------------------------------------
 * Chaque plan expose `chariowProductId` : à remplacer par l'ID produit
 * Chariow réel de votre boutique pour activer les paiements et la
 * génération automatique des clés de licence (webhook /api/webhooks/chariow).
 */ __turbopack_context__.s([
    "PLANS",
    ()=>PLANS,
    "getPlan",
    ()=>getPlan,
    "parseLicenseKey",
    ()=>parseLicenseKey
]);
const PLANS = [
    {
        id: "FREE",
        name: "Gratuit",
        tagline: "Pour découvrir la plateforme",
        monthlyPrice: 0,
        featured: false,
        limits: {
            videosPerDay: 5,
            imagesPerBatch: 3,
            maxUpscale: 2,
            removeWatermark: false,
            historyDays: 7,
            support: "FAQ communautaire"
        },
        features: [
            "5 vidéos / jour (720p max)",
            "Suite Image complète (13 outils)",
            "Lots de 3 images maximum",
            "Miniature HD téléchargeable",
            "Historique 7 jours"
        ]
    },
    {
        id: "PRO",
        name: "Pro Créateur",
        tagline: "Pour les créateurs de contenu exigeants",
        monthlyPrice: 9.99,
        featured: true,
        limits: {
            videosPerDay: 100,
            imagesPerBatch: 30,
            maxUpscale: 4,
            removeWatermark: true,
            historyDays: 180,
            support: "Email prioritaire < 24h"
        },
        features: [
            "100 vidéos / jour jusqu'en 4K",
            "TikTok & Reels sans filigrane",
            "Lots de 30 images maximum",
            "Upscaler x4, filigrane par lot",
            "Historique 180 jours",
            "Support prioritaire < 24h"
        ],
        chariowProductId: "CHARIOW_PRO_PRODUCT_ID"
    },
    {
        id: "AGENCY",
        name: "Agence",
        tagline: "Pour les équipes et volumes industriels",
        monthlyPrice: 29.99,
        featured: false,
        limits: {
            videosPerDay: 500,
            imagesPerBatch: 200,
            maxUpscale: 8,
            removeWatermark: true,
            historyDays: "illimité",
            support: "Support dédié + Slack"
        },
        features: [
            "500 vidéos / jour, 8K si dispo",
            "Lots de 200 images maximum",
            "Membres d'équipe illimités",
            "API & webhooks Chariow inclus",
            "Historique illimité",
            "Support dédié + canal Slack"
        ],
        chariowProductId: "CHARIOW_AGENCY_PRODUCT_ID"
    }
];
function getPlan(id) {
    return PLANS.find((p)=>p.id === id) ?? PLANS[0];
}
function parseLicenseKey(key) {
    const clean = key.trim().toUpperCase();
    const m = /^WD-(PRO|AGENCY)-[A-Z0-9]{4}-[A-Z0-9]{4}$/.exec(clean);
    if (!m) return null;
    return {
        plan: m[1]
    };
}
}),
"[project]/src/app/api/settings/route.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "GET",
    ()=>GET,
    "PUT",
    ()=>PUT
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/server.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v4$2f$classic$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__ = __turbopack_context__.i("[project]/node_modules/zod/v4/classic/external.js [app-route] (ecmascript) <export * as z>");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$prisma$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/prisma.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/auth.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$plans$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/plans.ts [app-route] (ecmascript)");
;
;
;
;
;
async function GET() {
    const session = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getSession"])();
    if (!session) return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
        error: "Non authentifié"
    }, {
        status: 401
    });
    const user = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$prisma$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["prisma"].user.findUnique({
        where: {
            id: session.userId
        },
        select: {
            id: true,
            name: true,
            email: true,
            plan: true,
            licenseKey: true,
            createdAt: true,
            _count: {
                select: {
                    mediaHistory: true
                }
            }
        }
    });
    if (!user) return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
        error: "Utilisateur introuvable"
    }, {
        status: 404
    });
    return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
        user
    });
}
const updateSchema = __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v4$2f$classic$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].object({
    name: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v4$2f$classic$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].string().min(2).max(80).optional(),
    licenseKey: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v4$2f$classic$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].string().max(60).optional().nullable()
});
async function PUT(request) {
    const session = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getSession"])();
    if (!session) return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
        error: "Non authentifié"
    }, {
        status: 401
    });
    const parsed = updateSchema.safeParse(await request.json());
    if (!parsed.success) {
        return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            error: "Données invalides"
        }, {
            status: 400
        });
    }
    const { name, licenseKey } = parsed.data;
    const data = {};
    if (typeof name === "string") data.name = name;
    if (licenseKey !== undefined) {
        if (licenseKey === null || licenseKey.trim() === "") {
            // Désactivation de la licence
            data.licenseKey = null;
            data.licensePlan = null;
            data.plan = "FREE";
        } else {
            const parsedLicense = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$plans$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["parseLicenseKey"])(licenseKey);
            if (!parsedLicense) {
                return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                    error: "Format de clé invalide. Format attendu : WD-PRO-XXXX-XXXX ou WD-AGENCY-XXXX-XXXX (clé fournie après achat sur Chariow)."
                }, {
                    status: 400
                });
            }
            // Validation Chariow : si CHARIOW_API_KEY est configurée, la clé est vérifiée
            // via l'API officielle Chariow avant activation (voir src/lib/chariow.ts).
            const { validateChariowLicense } = await __turbopack_context__.A("[project]/src/lib/chariow.ts [app-route] (ecmascript, async loader)");
            let activationPlan = parsedLicense.plan;
            if (process.env.CHARIOW_API_KEY) {
                const validation = await validateChariowLicense(licenseKey);
                if (!validation.valid) {
                    return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                        error: validation.message ?? "Clé de licence refusée par Chariow"
                    }, {
                        status: 400
                    });
                }
                activationPlan = validation.plan ?? parsedLicense.plan;
            }
            data.licenseKey = licenseKey.trim().toUpperCase();
            data.licensePlan = activationPlan;
            data.plan = activationPlan;
        }
    }
    const user = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$prisma$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["prisma"].user.update({
        where: {
            id: session.userId
        },
        data,
        select: {
            id: true,
            name: true,
            email: true,
            plan: true,
            licenseKey: true
        }
    });
    return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
        user
    });
}
}),
];

//# sourceMappingURL=%5Broot-of-the-server%5D__6173ea46._.js.map