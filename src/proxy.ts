import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

const AUTH_COOKIE = "wd_token";

/** Même clé de secours dev que src/lib/auth.ts (runtime Edge : pas d'import possible). */
const DEV_FALLBACK_SECRET = "webgiverse-drop-dev-secret-not-for-production";

/**
 * Proxy Webgiverse Drop (ex-middleware, convention Next.js 16) :
 * - Protège toutes les routes /dashboard/** (redirection vers /login si non authentifié)
 * - Redirige /login, /register, /forgot-password et /reset-password vers /dashboard si déjà authentifié
 * - Vérifie le JWT HS256 (jose) côté Edge, sans accès base de données
 */
async function verifyToken(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  const rawSecret = process.env.JWT_SECRET;
  const secretValue =
    rawSecret && rawSecret.length >= 16 ? rawSecret : process.env.NODE_ENV === "production" ? "" : DEV_FALLBACK_SECRET;
  if (!secretValue) return false;
  try {
    await jwtVerify(token, new TextEncoder().encode(secretValue), { issuer: "webgiverse-drop" });
    return true;
  } catch {
    return false;
  }
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(AUTH_COOKIE)?.value;
  const authenticated = await verifyToken(token);

  const isDashboard = pathname.startsWith("/dashboard");
  const isAuthPage =
    pathname === "/login" ||
    pathname === "/register" ||
    pathname === "/forgot-password" ||
    pathname === "/reset-password";

  if (isDashboard && !authenticated) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (isAuthPage && authenticated) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export default proxy;

export const config = {
  matcher: ["/dashboard/:path*", "/login", "/register", "/forgot-password", "/reset-password"],
};
