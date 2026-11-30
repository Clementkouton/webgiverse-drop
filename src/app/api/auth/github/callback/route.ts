import { NextRequest, NextResponse } from "next/server";
import { OAUTH_STATE_COOKIE, exchangeCodeForToken, finalizeOAuthSignIn, buildRedirectUri, type OAuthProfile } from "@/lib/oauth";

/**
 * GET /api/auth/github/callback
 * Échange le `code`, récupère le profil GitHub et l'email principal vérifié
 * (`/user` + `/user/emails`), enregistre l'utilisateur dans Neon, crée la
 * session cookie JWT et redirige vers /dashboard.
 */
export async function GET(request: NextRequest) {
  const origin = request.nextUrl.origin;
  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  const cookieState = request.cookies.get(OAUTH_STATE_COOKIE)?.value;

  const fail = (errorCode: string) => {
    const back = new URL("/login", origin);
    back.searchParams.set("oauth_error", errorCode);
    return NextResponse.redirect(back);
  };

  if (!code) return fail("missing_code");
  if (!state || !cookieState || state !== cookieState) return fail("invalid_state");

  const clientId = process.env.GITHUB_CLIENT_ID;
  const clientSecret = process.env.GITHUB_CLIENT_SECRET;
  if (!clientId || !clientSecret) return fail("github_not_configured");

  try {
    const accessToken = await exchangeCodeForToken("https://github.com/login/oauth/access_token", {
      client_id: clientId,
      client_secret: clientSecret,
      code,
      redirect_uri: buildRedirectUri(origin, "github"),
    });

    const headers = {
      Authorization: `Bearer ${accessToken}`,
      Accept: "application/vnd.github+json",
      "User-Agent": "Webgiverse-Drop",
    };

    // 1. Profil public
    const profileRes = await fetch("https://api.github.com/user", {
      headers,
      signal: AbortSignal.timeout(15_000),
    });
    if (!profileRes.ok) return fail("profile_error");
    const ghUser = (await profileRes.json()) as {
      id?: number;
      login?: string;
      name?: string | null;
      email?: string | null;
      avatar_url?: string;
    };
    if (!ghUser.id) return fail("profile_incomplete");

    // 2. Email principal vérifié (GitHub ne l'expose pas toujours via /user)
    let email = ghUser.email;
    if (!email) {
      const emailsRes = await fetch("https://api.github.com/user/emails", {
        headers,
        signal: AbortSignal.timeout(15_000),
      });
      if (emailsRes.ok) {
        const emails = (await emailsRes.json()) as Array<{ email: string; primary: boolean; verified: boolean }>;
        email = emails.find((e) => e.primary && e.verified)?.email ?? emails.find((e) => e.verified)?.email ?? null;
      }
    }
    if (!email) return fail("email_unavailable");

    const normalized: OAuthProfile = {
      providerId: String(ghUser.id),
      email,
      name: (ghUser.name?.trim() || ghUser.login || email.split("@")[0]).trim(),
      avatarUrl: ghUser.avatar_url ?? null,
    };

    await finalizeOAuthSignIn("github", normalized);

    const dashboard = new URL("/dashboard", origin);
    const response = NextResponse.redirect(dashboard.toString());
    response.cookies.set(OAUTH_STATE_COOKIE, "", { path: "/", maxAge: 0 });
    return response;
  } catch (error) {
    console.error("[auth/github/callback]", error instanceof Error ? error.message : error);
    return fail("github_exchange_failed");
  }
}
