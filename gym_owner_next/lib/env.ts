export const env = {
  // Always route browser requests through Next.js server-side /api/[...path]
  apiUrl: "/api",
  socketUrl: process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:5000",
  googleClientId:
    process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ||
    "123767483603-urperi4kp0v46u5c5ihe97s078rh76mu.apps.googleusercontent.com",
} as const;

export function getBackendApiUrl(): string {
  if (typeof window !== "undefined") {
    throw new Error("getBackendApiUrl() is server-only");
  }
  const raw =
    process.env.BACKEND_API_URL ||
    process.env.API_URL ||
    "http://localhost:5000/api";
  return raw.replace(/\/+$/, "");
}

export function getBackendBaseUrl(): string {
  return getBackendApiUrl().replace(/\/api$/, "");
}
