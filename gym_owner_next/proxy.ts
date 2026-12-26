import { NextRequest, NextResponse } from "next/server";

const AUTH_COOKIE_NAME = "gym_owner_token";

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/members",
  "/trainers",
  "/trainer-details",
  "/staff",
  "/plans",
  "/attendance",
  "/payments",
  "/expenses",
  "/inventory",
  "/equipment",
  "/reports",
  "/notifications",
  "/support",
  "/broadcasts",
  "/settings",
  "/profile",
  "/gym-setup",
  "/start-trial",
  "/choose-plan",
  "/payment",
  "/success",
];

function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

function getClearedCookieOptions() {
  const domain = process.env.AUTH_COOKIE_DOMAIN?.trim();
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 0,
    expires: new Date(0),
    ...(domain ? { domain } : {}),
  };
}

function applyNoStoreHeaders(res: NextResponse): NextResponse {
  res.headers.set(
    "Cache-Control",
    "no-store, no-cache, must-revalidate, private, max-age=0",
  );
  res.headers.set("Pragma", "no-cache");
  res.headers.set("Expires", "0");
  res.headers.set("Vary", "Cookie, Authorization");
  return res;
}

/**
 * Enforces presence of the session cookie on protected routes before SSR runs,
 * prevents browser/bfcache caching of protected documents, and forwards the
 * canonical request pathname to server layout guards.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const rawCookie = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  const token = rawCookie?.trim();

  if (isProtectedPath(pathname) && !token) {
    const redirectRes = NextResponse.redirect(new URL("/login", request.url));
    if (rawCookie !== undefined) {
      redirectRes.cookies.set(AUTH_COOKIE_NAME, "", getClearedCookieOptions());
    }
    return applyNoStoreHeaders(redirectRes);
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-pathname", pathname);

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });

  if (
    isProtectedPath(pathname) ||
    pathname === "/login" ||
    pathname === "/signup" ||
    pathname === "/forgot-password" ||
    pathname.startsWith("/verify-email") ||
    pathname.startsWith("/suspended")
  ) {
    applyNoStoreHeaders(response);
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js)$).*)",
  ],
};
