import { NextRequest, NextResponse } from "next/server";

const AUTH_COOKIE_NAME = "superadmin_token";

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/gyms",
  "/subscriptions",
  "/finance",
  "/analytics",
  "/reports",
  "/plans",
  "/support",
  "/broadcast",
  "/profile",
  "/settings",
];

function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value?.trim();

  if (isProtectedPath(pathname) && !token) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js)$).*)",
  ],
};
