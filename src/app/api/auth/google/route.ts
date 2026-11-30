import { NextRequest, NextResponse } from "next/server";
import { newOAuthState, OAUTH_STATE_COOKIE, buildRedirectUri } from "@/lib/oauth";

/**
 * GET /api/auth/google
 * Démarre le flux OAuth 2.0 Google : redirige vers le consentement Google avec
 * les scopes `openid email profile` et un `state` CSRF sécurisé (cookie httpOnly).
 */
export async function GET(request: NextRequest) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) {
    const back = new URL("/login", request.nextUrl.origin);
    back.searchParams.set("oauth_error", "google_not_configured");
    return NextResponse.redirect(back);
  }

  const state = newOAuthState();
  const redirectUri = buildRedirectUri(request.nextUrl.origin, "google");

  const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authUrl.searchParams.set("client_id", clientId);
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", "openid email profile");
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("access_type", "online");
  authUrl.searchParams.set("prompt", "select_account");

  const response = NextResponse.redirect(authUrl.toString());
  response.cookies.set(OAUTH_STATE_COOKIE, state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 10 * 60, // 10 minutes
  });
  return response;
}
