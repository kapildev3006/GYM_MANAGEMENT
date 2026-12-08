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

/**
 * Enforces presence of the session cookie on protected routes before SSR runs
 * and forwards the canonical request pathname to server layout guards.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value?.trim();

  if (isProtectedPath(pathname) && !token) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-pathname", pathname);

  return NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js)$).*)",
  ],
};
