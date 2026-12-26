import { NextRequest, NextResponse } from "next/server";
import { getBackendApiUrl } from "@/lib/env";

export const AUTH_COOKIE_NAME = "gym_owner_token";
const COOKIE_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;

const PUBLIC_PATHS = new Set([
  "auth/login",
  "auth/signup",
  "auth/google-login",
  "auth/verify-email",
  "auth/verify-2fa",
  "auth/send-fallback-2fa",
  "auth/forgot-password",
  "auth/reset-password",
  "auth/check-email-2fa",
]);

function isPublicEndpoint(joinedPath: string): boolean {
  if (PUBLIC_PATHS.has(joinedPath)) return true;
  if (joinedPath.startsWith("support/suspensions/public/")) return true;
  if (joinedPath === "notifications/vapid-public-key") return true;
  return false;
}

function shouldIssueTokenCookie(joinedPath: string): boolean {
  return (
    joinedPath === "auth/login" ||
    joinedPath === "auth/google-login" ||
    joinedPath === "auth/verify-2fa" ||
    joinedPath === "auth/verify-email" ||
    joinedPath === "auth/signup"
  );
}

function getAuthCookieOptions(maxAge: number) {
  const domain = process.env.AUTH_COOKIE_DOMAIN?.trim();
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge,
    ...(maxAge === 0 ? { expires: new Date(0) } : {}),
    ...(domain ? { domain } : {}),
  };
}

function setAuthCookie(res: NextResponse, token: string) {
  res.cookies.set(
    AUTH_COOKIE_NAME,
    token,
    getAuthCookieOptions(COOKIE_MAX_AGE_SECONDS),
  );
}

function clearAuthCookie(res: NextResponse) {
  res.cookies.set(AUTH_COOKIE_NAME, "", getAuthCookieOptions(0));
}

function applyNoStoreHeaders(res: NextResponse): NextResponse {
  res.headers.set(
    "Cache-Control",
    "no-store, no-cache, must-revalidate, private, max-age=0",
  );
  res.headers.set("Pragma", "no-cache");
  res.headers.set("Expires", "0");
  return res;
}

async function handleProxy(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> },
) {
  const { path } = await context.params;
  const joinedPath = path.join("/");

  const cookieToken = req.cookies.get(AUTH_COOKIE_NAME)?.value?.trim();
  const headerAuth = req.headers.get("authorization");
  const headerToken = headerAuth?.startsWith("Bearer ")
    ? headerAuth.slice(7).trim()
    : "";
  const token = cookieToken || headerToken;

  if (joinedPath === "auth/logout" && req.method === "POST") {
    if (token) {
      const backendBase = getBackendApiUrl();
      await fetch(`${backendBase}/auth/logout`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        cache: "no-store",
      }).catch(() => {});
    }
    const res = NextResponse.json({ message: "Logged out" }, { status: 200 });
    clearAuthCookie(res);
    return applyNoStoreHeaders(res);
  }

  if (!token && !isPublicEndpoint(joinedPath)) {
    return applyNoStoreHeaders(
      NextResponse.json({ message: "NO_TOKEN" }, { status: 401 }),
    );
  }

  const backendBase = getBackendApiUrl();
  const targetUrl = `${backendBase}/${joinedPath}${req.nextUrl.search}`;

  const forwardHeaders = new Headers();
  const contentType = req.headers.get("content-type");
  if (contentType) forwardHeaders.set("content-type", contentType);
  const accept = req.headers.get("accept");
  if (accept) forwardHeaders.set("accept", accept);
  const userAgent = req.headers.get("user-agent");
  if (userAgent) forwardHeaders.set("user-agent", userAgent);
  const forwardedFor = req.headers.get("x-forwarded-for");
  if (forwardedFor) forwardHeaders.set("x-forwarded-for", forwardedFor);
  if (token) {
    forwardHeaders.set("authorization", `Bearer ${token}`);
  }

  const hasBody =
    req.method !== "GET" && req.method !== "HEAD" && req.method !== "OPTIONS";
  const bodyBuffer = hasBody ? await req.arrayBuffer() : undefined;

  let upstream: Response;
  try {
    upstream = await fetch(targetUrl, {
      method: req.method,
      headers: forwardHeaders,
      body: bodyBuffer && bodyBuffer.byteLength > 0 ? bodyBuffer : undefined,
      cache: "no-store",
    });
  } catch (err) {
    return applyNoStoreHeaders(
      NextResponse.json(
        {
          message:
            err instanceof Error
              ? `Backend unreachable: ${err.message}`
              : "Backend server unreachable",
        },
        { status: 502 },
      ),
    );
  }

  const upstreamContentType = upstream.headers.get("content-type") || "";
  const isJson = upstreamContentType.includes("application/json");

  if (!isJson) {
    const raw = await upstream.arrayBuffer();
    const res = new NextResponse(raw, {
      status: upstream.status,
      headers: upstreamContentType
        ? { "content-type": upstreamContentType }
        : undefined,
    });
    if (upstream.status === 401) clearAuthCookie(res);
    return applyNoStoreHeaders(res);
  }

  const json = (await upstream.json().catch(() => ({}))) as Record<
    string,
    unknown
  >;

  let issuedToken: string | null = null;
  if (
    upstream.ok &&
    shouldIssueTokenCookie(joinedPath) &&
    typeof json.token === "string" &&
    json.token
  ) {
    issuedToken = json.token;
  }

  // Keep JWT exclusively inside the server-managed httpOnly cookie
  const safePayload =
    issuedToken !== null
      ? { ...json, token: undefined, authenticated: true }
      : json;

  const res = NextResponse.json(safePayload, { status: upstream.status });

  if (issuedToken) {
    setAuthCookie(res, issuedToken);
  } else if (
    joinedPath === "auth/me" &&
    upstream.ok &&
    headerToken &&
    !cookieToken
  ) {
    setAuthCookie(res, headerToken);
  } else if (
    upstream.status === 401 ||
    (upstream.status === 403 && Boolean(json.isSuspended))
  ) {
    clearAuthCookie(res);
  }

  return applyNoStoreHeaders(res);
}

export const GET = handleProxy;
export const POST = handleProxy;
export const PUT = handleProxy;
export const PATCH = handleProxy;
export const DELETE = handleProxy;
