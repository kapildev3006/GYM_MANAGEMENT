import { cookies } from "next/headers";
import { getBackendApiUrl } from "@/lib/env";
import type {
  SuperadminEvent,
  SuperadminGymSearchItem,
  SuperadminNotification,
  SuperadminProfile,
} from "@/types/superadmin";

const AUTH_COOKIE_NAME = "superadmin_token";

export type ServerFetchResult<T> =
  | { status: "ok"; data: T }
  | { status: "unauthenticated" }
  | { status: "unauthorized" }
  | { status: "error"; message: string };

export async function serverFetchJson<T>(
  path: string,
): Promise<ServerFetchResult<T>> {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value?.trim();
  if (!token) {
    return { status: "unauthenticated" };
  }

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${getBackendApiUrl()}${normalizedPath}`;

  try {
    const res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      cache: "no-store",
    });

    if (res.status === 401 || res.status === 403) {
      return { status: "unauthorized" };
    }
    if (!res.ok) {
      return { status: "error", message: `Backend error (${res.status})` };
    }

    const data = (await res.json()) as T;
    return { status: "ok", data };
  } catch (err) {
    return {
      status: "error",
      message: err instanceof Error ? err.message : "Backend request failed",
    };
  }
}

export async function serverLoadSuperadminShell(): Promise<{
  authStatus: "authenticated" | "unauthenticated" | "unauthorized" | "error";
  errorMessage?: string;
  profile: SuperadminProfile | null;
  notifications: SuperadminNotification[];
  events: SuperadminEvent[];
  gymsDirectory: SuperadminGymSearchItem[];
}> {
  const meResult = await serverFetchJson<{ user?: Record<string, unknown> }>(
    "/auth/me",
  );
  if (meResult.status !== "ok") {
    return {
      authStatus:
        meResult.status === "unauthorized"
          ? "unauthorized"
          : meResult.status === "error"
            ? "error"
            : "unauthenticated",
      errorMessage:
        meResult.status === "error" ? meResult.message : undefined,
      profile: null,
      notifications: [],
      events: [],
      gymsDirectory: [],
    };
  }

  const u = meResult.data.user ?? {};
  if (u.role !== "superadmin") {
    return {
      authStatus: "unauthorized",
      profile: null,
      notifications: [],
      events: [],
      gymsDirectory: [],
    };
  }

  const rawSettings =
    u.settings && typeof u.settings === "object"
      ? (u.settings as Record<string, unknown>)
      : {};

  const profile: SuperadminProfile = {
    id: String(u._id ?? u.id ?? ""),
    fullName: String(u.name ?? "Super Admin"),
    email: String(u.email ?? ""),
    phone: String(u.phone ?? ""),
    role: String(u.role ?? "superadmin"),
    profileImage: typeof u.profileImage === "string" ? u.profileImage : null,
    createdBy: typeof u.createdBy === "string" ? u.createdBy : null,
    settings: {
      pushNotifications:
        typeof rawSettings.pushNotifications === "boolean"
          ? rawSettings.pushNotifications
          : true,
      systemAlerts:
        typeof rawSettings.systemAlerts === "boolean"
          ? rawSettings.systemAlerts
          : true,
      newGymSignups:
        typeof rawSettings.newGymSignups === "boolean"
          ? rawSettings.newGymSignups
          : true,
      paymentReceived:
        typeof rawSettings.paymentReceived === "boolean"
          ? rawSettings.paymentReceived
          : true,
      paymentFailures:
        typeof rawSettings.paymentFailures === "boolean"
          ? rawSettings.paymentFailures
          : true,
      twoFactorEnabled: Boolean(rawSettings.twoFactorEnabled),
    },
  };

  const [notifRes, eventsRes, gymsRes] = await Promise.all([
    serverFetchJson<Array<Record<string, unknown>>>("/notifications"),
    serverFetchJson<Array<Record<string, unknown>>>("/events"),
    serverFetchJson<Array<Record<string, unknown>>>("/superadmin/gyms"),
  ]);

  const notifications: SuperadminNotification[] =
    notifRes.status === "ok" && Array.isArray(notifRes.data)
      ? notifRes.data.map((n) => ({
          id: String(n._id ?? n.id ?? ""),
          title: String(n.title ?? ""),
          message: String(n.message ?? ""),
          timestamp: String(
            n.createdAt ?? n.timestamp ?? new Date().toISOString(),
          ),
          isRead: Boolean(n.isRead),
          type:
            n.type === "registration" ||
            n.type === "payment" ||
            n.type === "support" ||
            n.type === "system"
              ? n.type
              : "system",
          route: typeof n.route === "string" ? n.route : null,
        }))
      : [];

  const events: SuperadminEvent[] =
    eventsRes.status === "ok" && Array.isArray(eventsRes.data)
      ? eventsRes.data.map((ev) => ({
          id: String(ev._id ?? ev.id ?? ""),
          title: String(ev.title ?? ""),
          description: String(ev.description ?? ""),
          date: String(ev.date ?? new Date().toISOString()),
          color: String(ev.color ?? "#3B82F6"),
        }))
      : [];

  const gymsDirectory: SuperadminGymSearchItem[] =
    gymsRes.status === "ok" && Array.isArray(gymsRes.data)
      ? gymsRes.data.map((g) => ({
          id: String(g.id ?? g._id ?? ""),
          gymName: String(g.gymName ?? g.name ?? "Unknown"),
          ownerName: String(g.ownerName ?? "Unknown"),
          email: String(g.email ?? ""),
        }))
      : [];

  return {
    authStatus: "authenticated",
    profile,
    notifications,
    events,
    gymsDirectory,
  };
}
