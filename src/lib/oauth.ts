import "server-only";

import { randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";
import { signSessionToken, setSessionCookie, sessionPayloadFromUser } from "@/lib/auth";
import { sendEmail, welcomeEmailTemplate, getAppUrl } from "@/lib/mail";

/**
 * Socle commun OAuth 2.0 (Google & GitHub) — Webgiverse Drop
 * =========================================================
 * Les callbacks :
 *  1. vérifient le paramètre `state` (cookie httpOnly à courte durée),
 *  2. échangent le `code` contre un access_token,
 *  3. récupèrent le profil normalisé via fetchOAuthProfile(),
 *  4. créent ou mettent à jour l'utilisateur (prisma.user.upsert par email),
 *  5. posent le cookie de session JWT existant et redirigent vers /dashboard.
 */

export type OAuthProvider = "google" | "github";

export interface OAuthProfile {
  providerId: string;
  email: string;
  name: string;
  avatarUrl?: string | null;
}

/** État CSRF OAuth : aléatoire, vérifié côté callback via cookie `wd_oauth_state` */
export function newOAuthState(): string {
  return randomBytes(16).toString("hex");
}

export const OAUTH_STATE_COOKIE = "wd_oauth_state";

/** URI de redirection déclarée chez le provider (même origine que la requête) */
export function buildRedirectUri(origin: string, provider: OAuthProvider): string {
  const base = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") || origin.replace(/\/$/, "");
  return `${base}/api/auth/${provider}/callback`;
}

/**
 * Crée ou met à jour l'utilisateur OAuth (upsert par email) puis ouvre la session.
 * - Nouveau compte : passwordHash null, provider = google/github, email de bienvenue envoyé.
 * - Compte existant : provider, providerId et avatar mis à jour ; plan, rôle et
 *   mot de passe conservés (liaison de compte transparente).
 */
export async function finalizeOAuthSignIn(
  provider: OAuthProvider,
  profile: OAuthProfile
): Promise<{ isNewUser: boolean }> {
  const email = profile.email.toLowerCase().trim();
  const existing = await prisma.user.findUnique({ where: { email } });

  let user;
  let isNewUser = false;

  if (existing) {
    user = await prisma.user.update({
      where: { id: existing.id },
      data: {
        provider,
        providerId: profile.providerId,
        avatarUrl: profile.avatarUrl ?? existing.avatarUrl,
      },
    });
  } else {
    isNewUser = true;
    user = await prisma.user.create({
      data: {
        email,
        name: profile.name || email.split("@")[0],
        passwordHash: null,
        provider,
        providerId: profile.providerId,
        avatarUrl: profile.avatarUrl ?? null,
        plan: "FREE",
        role: "USER",
      },
    });

    const welcome = welcomeEmailTemplate(user.name);
    sendEmail({ to: user.email, subject: welcome.subject, html: welcome.html }).catch((err) =>
      console.warn(`[oauth/${provider}] email de bienvenue non envoyé :`, err instanceof Error ? err.message : err)
    );
  }

  const token = await signSessionToken(sessionPayloadFromUser(user));
  await setSessionCookie(token);
  return { isNewUser };
}

/** Échange standard du code d'autorisation contre un access_token (POST form) */
export async function exchangeCodeForToken(
  tokenUrl: string,
  params: Record<string, string>
): Promise<string> {
  const res = await fetch(tokenUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    },
    body: new URLSearchParams(params).toString(),
    signal: AbortSignal.timeout(20_000),
  });
  const data = (await res.json().catch(() => ({}))) as { access_token?: string; error_description?: string };
  if (!res.ok || !data.access_token) {
    throw new Error(data.error_description || `Échange du code OAuth impossible (${res.status})`);
  }
  return data.access_token;
}

/** Redirect de retour vers /login avec un code d'erreur lisible dans l'UI */
export function loginErrorRedirect(origin: string, code: string): Response {
  const url = new URL("/login", getAppUrl().startsWith("http") && origin ? origin : origin);
  const redirect = new URL("/login", origin);
  redirect.searchParams.set("oauth_error", code);
  return Response.redirect(redirect.toString(), 302);
}
