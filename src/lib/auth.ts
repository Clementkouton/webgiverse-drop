import "server-only";

import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

/**
 * Authentification Webgiverse Drop
 * - Mots de passe : bcryptjs (hash en base)
 * - Session : JWT HS256 signé avec `jose`, stocké dans un cookie httpOnly
 * - Le middleware vérifie le JWT côté Edge sur toutes les routes /dashboard
 */

export const AUTH_COOKIE = "wd_token";
const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 jours

/** Clé de secours utilisée UNIQUEMENT en développement quand JWT_SECRET est absente du .env. */
const DEV_FALLBACK_SECRET = "webgiverse-drop-dev-secret-not-for-production";

function getSecretKey(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 16) {
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        "JWT_SECRET manquant ou trop court (min. 16 caractères). Ajoutez JWT_SECRET=\"...\" dans vos variables d'environnement de production."
      );
    }
    console.warn(
      "[auth] JWT_SECRET absent ou trop court dans le .env — clé de développement temporaire utilisée. " +
        "Générez-en une avant la mise en production : node -e \"console.log(require('crypto').randomBytes(64).toString('hex'))\""
    );
    return new TextEncoder().encode(DEV_FALLBACK_SECRET);
  }
  return new TextEncoder().encode(secret);
}

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  plan: "FREE" | "PRO" | "AGENCY";
  role?: "USER" | "ADMIN";
  provider?: "credentials" | "google" | "github";
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuedAt()
    .setIssuer("webgiverse-drop")
    .setExpirationTime(`${TOKEN_TTL_SECONDS}s`)
    .sign(getSecretKey());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey(), {
      issuer: "webgiverse-drop",
    });
    if (!payload.userId || !payload.email) return null;
    return {
      userId: payload.userId as string,
      email: payload.email as string,
      name: payload.name as string,
      plan: (payload.plan as SessionPayload["plan"]) ?? "FREE",
      role: (payload.role as SessionPayload["role"]) ?? "USER",
      provider: (payload.provider as SessionPayload["provider"]) ?? "credentials",
    };
  } catch {
    return null;
  }
}

/** Pose le cookie httpOnly de session (Server Actions / Route Handlers) */
export async function setSessionCookie(token: string) {
  const cookieStore = await cookies();
  cookieStore.set(AUTH_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: TOKEN_TTL_SECONDS,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.set(AUTH_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

/** Récupère la session courante depuis le cookie */
export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

/** Construit le payload de session standard depuis un enregistrement User complet */
export function sessionPayloadFromUser(user: {
  id: string;
  email: string;
  name: string;
  plan: "FREE" | "PRO" | "AGENCY";
  role: "USER" | "ADMIN";
  provider: string;
}): SessionPayload {
  return {
    userId: user.id,
    email: user.email,
    name: user.name,
    plan: user.plan,
    role: user.role,
    provider: (user.provider as SessionPayload["provider"]) ?? "credentials",
  };
}

/** Récupère l'utilisateur complet (base de données) depuis la session */
export async function getCurrentUser() {
  const session = await getSession();
  if (!session) return null;
  return prisma.user.findUnique({ where: { id: session.userId } });
}
