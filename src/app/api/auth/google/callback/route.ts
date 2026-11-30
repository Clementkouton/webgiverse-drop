import { NextRequest, NextResponse } from "next/server";
import { OAUTH_STATE_COOKIE, exchangeCodeForToken, finalizeOAuthSignIn, buildRedirectUri, type OAuthProfile } from "@/lib/oauth";

/**
 * GET /api/auth/google/callback
 * Échange le `code` contre un access_token, récupère le profil Google
 * (`email`, `name`, `picture`), upsert l'utilisateur dans Neon, pose le cookie
 * de session JWT et redirige vers /dashboard.
 */
export async function GET(request: NextRequest) {
  const origin = request.nextUrl.origin;
  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  const cookieState = request.cookies.get(OAUTH_STATE_COOKIE)?.value;

  const fail = (code_err: string) => {
    const back = new URL("/login", origin);
    back.searchParams.set("oauth_error", code_err);
    return NextResponse.redirect(back);
  };

  if (!code) return fail("missing_code");
  if (!state || !cookieState || state !== cookieState) return fail("invalid_state");

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) return fail("google_not_configured");

  try {
    const accessToken = await exchangeCodeForToken("https://oauth2.googleapis.com/token", {
      client_id: clientId,
      client_secret: clientSecret,
      code,
      grant_type: "authorization_code",
      redirect_uri: buildRedirectUri(origin, "google"),
    });

    const profileRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: { Authorization: `Bearer ${accessToken}` },
      signal: AbortSignal.timeout(15_000),
    });
    if (!profileRes.ok) return fail("profile_error");

    const profile = (await profileRes.json()) as {
      sub?: string;
      email?: string;
      email_verified?: boolean;
      name?: string;
      picture?: string;
    };

    if (!profile.sub || !profile.email) return fail("profile_incomplete");
    if (profile.email_verified === false) return fail("email_unverified");

    const normalized: OAuthProfile = {
      providerId: profile.sub,
      email: profile.email,
      name: profile.name?.trim() || profile.email.split("@")[0],
      avatarUrl: profile.picture ?? null,
    };

    await finalizeOAuthSignIn("google", normalized);

    // Nettoie le cookie d'état puis rejoint le dashboard
    const dashboard = new URL("/dashboard", origin);
    const response = NextResponse.redirect(dashboard.toString());
    response.cookies.set(OAUTH_STATE_COOKIE, "", { path: "/", maxAge: 0 });
    return response;
  } catch (error) {
    console.error("[auth/google/callback]", error instanceof Error ? error.message : error);
    return fail("google_exchange_failed");
  }
}
