import { NextRequest, NextResponse } from "next/server";
import { newOAuthState, OAUTH_STATE_COOKIE, buildRedirectUri } from "@/lib/oauth";

/**
 * GET /api/auth/github
 * Démarre le flux OAuth GitHub avec le scope `user:email` et un `state` CSRF
 * sécurisé stocké dans un cookie httpOnly.
 */
export async function GET(request: NextRequest) {
  const clientId = process.env.GITHUB_CLIENT_ID;
  if (!clientId) {
    const back = new URL("/login", request.nextUrl.origin);
    back.searchParams.set("oauth_error", "github_not_configured");
    return NextResponse.redirect(back);
  }

  const state = newOAuthState();
  const redirectUri = buildRedirectUri(request.nextUrl.origin, "github");

  const authUrl = new URL("https://github.com/login/oauth/authorize");
  authUrl.searchParams.set("client_id", clientId);
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("scope", "user:email");
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("allow_signup", "true");

  const response = NextResponse.redirect(authUrl.toString());
  response.cookies.set(OAUTH_STATE_COOKIE, state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 10 * 60,
  });
  return response;
}
