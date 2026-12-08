import { cookies } from "next/headers";
import { getBackendApiUrl } from "@/lib/env";
import type {
  DashboardData,
  EventItem,
  NotificationItem,
  UserData,
} from "@/types/dashboard";
import type { Member, PlanOption, TrainerOption } from "@/types/member";

const AUTH_COOKIE_NAME = "gym_owner_token";

export type ServerFetchResult<T> =
  | { status: "ok"; data: T }
  | { status: "unauthenticated" }
  | { status: "unauthorized" }
  | { status: "suspended"; suspensionId?: string }
  | { status: "error"; message: string };

/**
 * Fetches JSON directly from the Express backend during Next.js SSR using
 * the `httpOnly` `gym_owner_token` cookie.
 */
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

    if (res.status === 401) {
      return { status: "unauthorized" };
    }
    if (res.status === 403) {
      const body = (await res.json().catch(() => ({}))) as {
        isSuspended?: boolean;
        suspensionId?: string;
        message?: string;
      };
      if (body.isSuspended) {
        return { status: "suspended", suspensionId: body.suspensionId };
      }
      return {
        status: "error",
        message: body.message || "Access forbidden (403)",
      };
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

export async function serverLoadShellData(): Promise<{
  authStatus: "authenticated" | "unauthenticated" | "unauthorized" | "error";
  suspensionId?: string;
  isSuspended?: boolean;
  userData: UserData | null;
  events: EventItem[];
  notifications: NotificationItem[];
}> {
  const meResult = await serverFetchJson<UserData>("/auth/me");
  if (meResult.status === "suspended") {
    return {
      authStatus: "unauthorized",
      isSuspended: true,
      suspensionId: meResult.suspensionId,
      userData: null,
      events: [],
      notifications: [],
    };
  }
  if (meResult.status !== "ok") {
    return {
      authStatus:
        meResult.status === "unauthorized"
          ? "unauthorized"
          : meResult.status === "error"
            ? "error"
            : "unauthenticated",
      userData: null,
      events: [],
      notifications: [],
    };
  }

  const [eventsRes, notifRes] = await Promise.all([
    serverFetchJson<Array<{ _id?: string; id?: string; title?: string; date?: string }>>(
      "/events",
    ),
    serverFetchJson<Array<Record<string, unknown>>>("/notifications"),
  ]);

  const events: EventItem[] =
    eventsRes.status === "ok" && Array.isArray(eventsRes.data)
      ? eventsRes.data.map((e) => ({
          id: String(e._id ?? e.id ?? ""),
          title: String(e.title ?? ""),
          date: String(e.date ?? ""),
        }))
      : [];

  const notifications: NotificationItem[] =
    notifRes.status === "ok" && Array.isArray(notifRes.data)
      ? notifRes.data.map((n) => ({
          id: String(n._id ?? n.id ?? ""),
          title: String(n.title ?? "Notification"),
          message: String(n.message ?? ""),
          timestamp: String(
            n.createdAt ?? n.timestamp ?? new Date().toISOString(),
          ),
          type: String(n.type ?? "System"),
          isRead: Boolean(n.isRead),
          targetRoute:
            typeof n.targetRoute === "string"
              ? n.targetRoute
              : typeof n.route === "string"
                ? n.route
                : null,
        }))
      : [];

  return {
    authStatus: "authenticated",
    userData: meResult.data,
    events,
    notifications,
  };
}

export async function serverLoadDashboardData(): Promise<{
  mode: "live" | "unauthenticated" | "error";
  data: DashboardData | null;
  errorMessage?: string;
}> {
  const res = await serverFetchJson<DashboardData>("/dashboard/stats");
  if (res.status === "ok") {
    return { mode: "live", data: res.data };
  }
  if (res.status === "error") {
    return { mode: "error", data: null, errorMessage: res.message };
  }
  return { mode: "unauthenticated", data: null };
}

export async function serverLoadMembersBundle(): Promise<{
  mode: "live" | "unauthenticated" | "error";
  members: Member[];
  plans: PlanOption[];
  trainers: TrainerOption[];
  errorMessage?: string;
}> {
  const [mRes, pRes, tRes] = await Promise.all([
    serverFetchJson<Array<Record<string, unknown>>>("/members"),
    serverFetchJson<Array<Record<string, unknown>>>("/plans"),
    serverFetchJson<Array<Record<string, unknown>>>("/trainers"),
  ]);

  if (mRes.status === "ok") {
    const members: Member[] = Array.isArray(mRes.data)
      ? mRes.data.map((raw) => ({
          id: String(raw._id ?? raw.id ?? ""),
          name: String(raw.name ?? ""),
          email: String(raw.email ?? ""),
          phone: String(raw.phone ?? ""),
          membershipPlan: String(raw.membershipPlan ?? ""),
          status: String(raw.status ?? "Active"),
          joinDate: String(raw.joinDate ?? new Date().toISOString()),
          expiryDate: String(raw.expiryDate ?? new Date().toISOString()),
          totalCheckIns: Number(raw.totalCheckIns ?? 0),
          imageUrl: raw.imageUrl ? String(raw.imageUrl) : null,
          dob: raw.dob ? String(raw.dob) : null,
          address: String(raw.address ?? ""),
          documentUrl: raw.documentUrl ? String(raw.documentUrl) : null,
          trainerId: raw.trainerId ? String(raw.trainerId) : null,
        }))
      : [];

    const plans: PlanOption[] =
      pRes.status === "ok" && Array.isArray(pRes.data)
        ? pRes.data.map((p) => ({
            id: String(p._id ?? p.id ?? ""),
            name: String(p.name ?? ""),
            price: p.price !== undefined ? Number(p.price) : undefined,
            duration: p.duration ? String(p.duration) : undefined,
          }))
        : [];

    const trainers: TrainerOption[] =
      tRes.status === "ok" && Array.isArray(tRes.data)
        ? tRes.data.map((t) => ({
            id: String(t._id ?? t.id ?? ""),
            name: String(t.name ?? ""),
            specialization: t.specialization
              ? String(t.specialization)
              : undefined,
          }))
        : [];

    return { mode: "live", members, plans, trainers };
  }

  if (mRes.status === "error") {
    return {
      mode: "error",
      members: [],
      plans: [],
      trainers: [],
      errorMessage: mRes.message,
    };
  }

  return { mode: "unauthenticated", members: [], plans: [], trainers: [] };
}
