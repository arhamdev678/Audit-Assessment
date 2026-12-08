import { NextResponse, type NextRequest } from "next/server";
import { SESSION } from "@/config/limits";
import { AUTH_PATHS } from "@/features/auth/auth.types";
import { verifySessionCookieValue } from "@/features/auth/server/session";

/**
 * Optimistic admin redirects (UX only). It checks the JWT signature and expiry, never the
 * database: every admin route handler and page still calls requireRole / requirePageSession.
 */
export async function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  const token = request.cookies.get(SESSION.cookieName)?.value;
  const isSignedIn = token ? (await verifySessionCookieValue(token)) !== null : false;

  if (pathname === AUTH_PATHS.login) {
    // The page found the cookie's user missing or inactive: drop the cookie and show the form.
    if (searchParams.has(AUTH_PATHS.expiredParam)) {
      const response = NextResponse.next();
      response.cookies.delete(SESSION.cookieName);
      return response;
    }
    if (isSignedIn) return NextResponse.redirect(new URL(AUTH_PATHS.home, request.url));
    return NextResponse.next();
  }

  if (!isSignedIn) {
    const response = NextResponse.redirect(new URL(AUTH_PATHS.login, request.url));
    if (token) response.cookies.delete(SESSION.cookieName);
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
