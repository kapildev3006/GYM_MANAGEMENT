import { env } from "@/lib/env";
import type {
  ActiveSessionItem,
  BroadcastGymOwner,
  BroadcastHistoryItem,
  BroadcastStatusItem,
  SuperadminDashboardData,
  SuperadminEvent,
  SuperadminFinanceData,
  SuperadminGymDetails,
  SuperadminGymRow,
  SuperadminGymSearchItem,
  SuperadminNotification,
  SuperadminPersonDetails,
  SuperadminProfile,
  SuperadminSettings,
  SupportChatMessage,
  SupportTicket,
  TwoFactorSetupResponse,
} from "@/types/superadmin";

function getLegacyToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem("token");
}

async function apiFetch(
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  const headers = new Headers(init.headers);
  const legacyToken = getLegacyToken();
  if (legacyToken && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${legacyToken}`);
  }
  if (
    init.body &&
    !(init.body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }
  return fetch(`${env.apiUrl}${path}`, {
    ...init,
    headers,
    credentials: "include",
    cache: "no-store",
  });
}

async function extractErrorMessage(
  res: Response,
  fallback: string,
): Promise<string> {
  try {
    const text = await res.text();
    if (!text) return fallback;
    const parsed = JSON.parse(text) as { message?: string };
    return parsed.message || text;
  } catch {
    return fallback;
  }
}

async function throwApiError(res: Response, fallback: string): Promise<never> {
  if (res.status === 401) {
    throw new Error("NO_TOKEN");
  }
  throw new Error(await extractErrorMessage(res, fallback));
}

export interface SuperadminLoginResponse {
  _id?: string;
  name?: string;
  email?: string;
  profileImage?: string;
  role?: string;
  authenticated?: boolean;
  requires2FA?: boolean;
  userId?: string;
  method?: string;
  message?: string;
}

export async function loginSuperadminApi(
  email: string,
  password: string,
): Promise<SuperadminLoginResponse> {
  const res = await apiFetch("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  const data = (await res.json().catch(() => ({}))) as SuperadminLoginResponse;
  if (!res.ok) {
    throw new Error(data.message || `Login failed (${res.status})`);
  }
  if (!data.requires2FA && data.role && data.role !== "superadmin") {
    throw new Error("Access denied. Superadmin privileges required.");
  }
  return data;
}

export async function verifySuperadmin2FAApi(
  userId: string,
  code: string,
): Promise<SuperadminLoginResponse> {
  const res = await apiFetch("/auth/verify-2fa", {
    method: "POST",
    body: JSON.stringify({ userId, code }),
  });
  const data = (await res.json().catch(() => ({}))) as SuperadminLoginResponse;
  if (!res.ok) {
    throw new Error(data.message || `Verification failed (${res.status})`);
  }
  if (data.role && data.role !== "superadmin") {
    throw new Error("Access denied. Superadmin privileges required.");
  }
  return data;
}

export async function sendSuperadminFallback2FAApi(
  userId: string,
): Promise<{ message?: string }> {
  const res = await apiFetch("/auth/send-fallback-2fa", {
    method: "POST",
    body: JSON.stringify({ userId }),
  });
  const data = (await res.json().catch(() => ({}))) as { message?: string };
  if (!res.ok) {
    throw new Error(data.message || `Failed to send fallback code (${res.status})`);
  }
  return data;
}

export async function logoutSuperadminApi(): Promise<void> {
  await apiFetch("/auth/logout", { method: "POST" }).catch(() => {});
}

export async function forgotSuperadminPasswordApi(email: string): Promise<void> {
  const res = await apiFetch("/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
  const data = (await res.json().catch(() => ({}))) as { message?: string };
  if (!res.ok) {
    throw new Error(data.message || `Failed to send reset code (${res.status})`);
  }
}

export async function resetSuperadminPasswordApi(params: {
  email: string;
  code: string;
  newPassword: string;
}): Promise<void> {
  const res = await apiFetch("/auth/reset-password", {
    method: "POST",
    body: JSON.stringify(params),
  });
  const data = (await res.json().catch(() => ({}))) as { message?: string };
  if (!res.ok) {
    throw new Error(data.message || `Failed to reset password (${res.status})`);
  }
}

export async function fetchSuperadminProfile(): Promise<SuperadminProfile> {
  const res = await apiFetch("/auth/me");
  if (!res.ok) {
    await throwApiError(res, `Failed to fetch profile (${res.status})`);
  }
  const data = (await res.json()) as { user?: Record<string, unknown> };
  const u = data.user ?? {};
  const rawSettings =
    u.settings && typeof u.settings === "object"
      ? (u.settings as Record<string, unknown>)
      : {};
  return {
    id: String(u._id ?? u.id ?? ""),
    fullName: String(u.name ?? "Super Admin"),
    email: String(u.email ?? ""),
    phone: String(u.phone ?? ""),
    role: String(u.role ?? "Super Admin"),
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
}

export async function fetchSuperadminDashboard(): Promise<SuperadminDashboardData> {
  const res = await apiFetch("/superadmin/dashboard");
  if (!res.ok) {
    await throwApiError(res, `Failed to load dashboard (${res.status})`);
  }
  const raw = (await res.json()) as Record<string, unknown>;

  const rawStatus = (raw.gymStatus ?? {}) as Record<string, unknown>;
  const rawHealth = (raw.platformHealth ?? {}) as Record<string, unknown>;
  const rawPlanDist = (raw.planDistribution ?? {}) as Record<string, unknown>;
  const rawSignups = Array.isArray(raw.signups) ? raw.signups : [0, 0, 0, 0, 0, 0];
  const rawTrend = Array.isArray(raw.revenueTrend) ? raw.revenueTrend : [];
  const rawRecentGyms = Array.isArray(raw.recentGyms) ? raw.recentGyms : [];
  const rawRecentInvoices = Array.isArray(raw.recentInvoices)
    ? raw.recentInvoices
    : [];
  const rawActivities = Array.isArray(raw.activities) ? raw.activities : [];

  return {
    totalGyms: Number(raw.totalGyms ?? 0),
    activeGyms: Number(raw.activeGyms ?? 0),
    totalUsers: Number(raw.totalUsers ?? 0),
    mrr: Number(raw.mrr ?? 0),
    costs: Number(raw.costs ?? 0),
    profit: Number(raw.profit ?? 0),
    renewals: Number(raw.renewals ?? 0),
    gymStatus: {
      active: Number(rawStatus.active ?? 0),
      trial: Number(rawStatus.trial ?? 0),
      suspended: Number(rawStatus.suspended ?? 0),
      pending: Number(rawStatus.pending ?? 0),
    },
    revenueTrend: rawTrend.map((item) => {
      const point = item as Record<string, unknown>;
      return {
        month: String(point.month ?? ""),
        revenue: Number(point.revenue ?? 0),
      };
    }),
    platformHealth: {
      uptime: Number(rawHealth.uptime ?? 99.9),
      warnings: Number(rawHealth.warnings ?? 0),
      errors: Number(rawHealth.errors ?? 0),
    },
    planDistribution: {
      basic: Number(rawPlanDist.basic ?? 0),
      pro: Number(rawPlanDist.pro ?? 0),
      enterprise: Number(rawPlanDist.enterprise ?? 0),
    },
    signups: rawSignups.map((s) => Number(s ?? 0)),
    recentGyms: rawRecentGyms.map((g) => {
      const row = g as Record<string, unknown>;
      return {
        id: row.id ? String(row.id) : row._id ? String(row._id) : undefined,
        name: String(row.name ?? ""),
        plan: String(row.plan ?? "Pending"),
        status: String(row.status ?? "Pending"),
        date: String(row.date ?? ""),
      };
    }),
    recentInvoices: rawRecentInvoices.map((inv) => {
      const row = inv as Record<string, unknown>;
      return {
        id: String(row.id ?? row._id ?? ""),
        gymName: String(row.gymName ?? ""),
        ownerName: String(row.ownerName ?? "Gym Owner"),
        amount: Number(row.amount ?? 0),
        status: String(row.status ?? "Pending"),
      };
    }),
    activities: rawActivities.map((act) => {
      const row = act as Record<string, unknown>;
      return {
        title: String(row.title ?? ""),
        desc: String(row.desc ?? ""),
        time: String(row.time ?? ""),
        type: String(row.type ?? "system"),
        gymId: typeof row.gymId === "string" ? row.gymId : null,
      };
    }),
  };
}

export async function fetchSuperadminGymsSearch(): Promise<
  SuperadminGymSearchItem[]
> {
  const gyms = await fetchAllGyms();
  return gyms.map((g) => ({
    id: g.id,
    gymName: g.gymName,
    ownerName: g.ownerName,
    email: g.email,
  }));
}

export async function fetchAllGyms(): Promise<SuperadminGymRow[]> {
  const res = await apiFetch("/superadmin/gyms");
  if (!res.ok) {
    await throwApiError(res, `Failed to fetch gyms (${res.status})`);
  }
  const data = (await res.json().catch(() => [])) as Array<
    Record<string, unknown>
  >;
  if (!Array.isArray(data)) return [];
  return data.map((g) => {
    const gymName = String(g.gymName ?? g.name ?? "Unknown");
    const fallbackInitials =
      gymName.trim().slice(0, 2).toUpperCase() || "G";
    const rawRev = String(g.revenue ?? "$0");
    const formattedRevenue = rawRev.startsWith("$") ? rawRev : `$${rawRev}`;
    return {
      id: String(g.id ?? g._id ?? ""),
      initials: String(g.initials ?? fallbackInitials),
      gymName,
      location: String(g.location ?? "Unknown"),
      ownerName: String(g.ownerName ?? "Unknown"),
      email: String(g.email ?? "No email"),
      phone: String(g.phone ?? "No phone"),
      imageUrl: typeof g.imageUrl === "string" && g.imageUrl ? g.imageUrl : null,
      userStatus: typeof g.userStatus === "string" ? g.userStatus : undefined,
      plan: String(g.plan ?? "Basic"),
      status: String(g.status ?? "Pending"),
      activeMembers: Number(g.activeMembers ?? 0),
      revenue: formattedRevenue,
      registeredAt: String(g.registeredAt ?? ""),
    };
  });
}

export async function createGymOwnerApi(payload: {
  gymName: string;
  ownerName: string;
  location: string;
  email: string;
  phone?: string;
  plan: string;
  status: string;
}): Promise<SuperadminGymRow> {
  const res = await apiFetch("/superadmin/gyms", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    await throwApiError(res, `Failed to create gym owner (${res.status})`);
  }
  const g = (await res.json()) as Record<string, unknown>;
  const gymName = String(g.gymName ?? payload.gymName);
  const rawRev = String(g.revenue ?? "$0");
  return {
    id: String(g.id ?? g._id ?? ""),
    initials: String(
      g.initials ?? (gymName.trim().slice(0, 2).toUpperCase() || "G"),
    ),
    gymName,
    location: String(g.location ?? payload.location),
    ownerName: String(g.ownerName ?? payload.ownerName),
    email: String(g.email ?? payload.email),
    phone: String(g.phone ?? payload.phone ?? "No phone"),
    imageUrl: typeof g.imageUrl === "string" && g.imageUrl ? g.imageUrl : null,
    userStatus: typeof g.userStatus === "string" ? g.userStatus : undefined,
    plan: String(g.plan ?? payload.plan),
    status: String(g.status ?? payload.status),
    activeMembers: Number(g.activeMembers ?? 0),
    revenue: rawRev.startsWith("$") ? rawRev : `$${rawRev}`,
    registeredAt: String(g.registeredAt ?? new Date().toISOString()),
  };
}

export async function fetchGymDetails(
  gymId: string,
): Promise<SuperadminGymDetails> {
  const res = await apiFetch(
    `/superadmin/gyms/${encodeURIComponent(gymId)}`,
  );
  if (!res.ok) {
    await throwApiError(res, `Failed to fetch gym details (${res.status})`);
  }
  const raw = (await res.json()) as Record<string, unknown>;
  const stats = (raw.stats ?? {}) as Record<string, unknown>;
  const rawMembers = Array.isArray(raw.members) ? raw.members : [];
  const rawTrainers = Array.isArray(raw.trainers) ? raw.trainers : [];
  const rawStaff = Array.isArray(raw.staff) ? raw.staff : [];
  const rawActivities = Array.isArray(raw.recentActivity)
    ? raw.recentActivity
    : [];

  return {
    id: String(raw.id ?? raw._id ?? gymId),
    gymName: String(raw.gymName ?? "Unknown Gym"),
    location: String(raw.location ?? "Unknown"),
    ownerName: String(raw.ownerName ?? "Unknown Owner"),
    email: String(raw.email ?? "No email"),
    phone: String(raw.phone ?? "No phone"),
    imageUrl:
      typeof raw.imageUrl === "string" && raw.imageUrl ? raw.imageUrl : null,
    userStatus: String(raw.userStatus ?? "active"),
    plan: String(raw.plan ?? "Basic"),
    status: String(raw.status ?? "Pending"),
    registeredAt: String(raw.registeredAt ?? ""),
    stats: {
      totalMembers: Number(stats.totalMembers ?? rawMembers.length),
      monthlyRevenue: String(stats.monthlyRevenue ?? "$0"),
      growth: String(stats.growth ?? "+0%"),
    },
    members: rawMembers.map((m) => {
      const row = m as Record<string, unknown>;
      return {
        id: String(row.id ?? row._id ?? ""),
        name: String(row.name ?? "Unknown"),
        plan: String(row.plan ?? row.membershipPlan ?? "Basic"),
        date: String(row.date ?? row.joinDate ?? "Unknown"),
        status: String(row.status ?? "Active"),
        imageUrl:
          typeof row.imageUrl === "string" && row.imageUrl
            ? row.imageUrl
            : null,
      };
    }),
    trainers: rawTrainers.map((t) => {
      const row = t as Record<string, unknown>;
      return {
        id: String(row.id ?? row._id ?? ""),
        name: String(row.name ?? "Unknown"),
        role: String(row.role ?? row.specialization ?? "Trainer"),
        email: String(row.email ?? "N/A"),
        status: String(row.status ?? "Active"),
        imageUrl:
          typeof row.imageUrl === "string" && row.imageUrl
            ? row.imageUrl
            : null,
      };
    }),
    staff: rawStaff.map((s) => {
      const row = s as Record<string, unknown>;
      return {
        id: String(row.id ?? row._id ?? ""),
        name: String(row.name ?? "Unknown"),
        role: String(row.role ?? "Staff"),
        email: String(row.email ?? "N/A"),
        status: String(row.status ?? "Active"),
        imageUrl:
          typeof row.imageUrl === "string" && row.imageUrl
            ? row.imageUrl
            : null,
      };
    }),
    recentActivity: rawActivities.map((a) => {
      const row = a as Record<string, unknown>;
      return {
        id: String(row.id ?? ""),
        title: String(row.title ?? "Activity"),
        date: String(row.date ?? ""),
        icon: String(row.icon ?? "activity"),
      };
    }),
  };
}

export async function fetchPersonDetails(
  role: string,
  personId: string,
): Promise<SuperadminPersonDetails> {
  const res = await apiFetch(
    `/superadmin/person/${encodeURIComponent(role)}/${encodeURIComponent(personId)}`,
  );
  if (!res.ok) {
    await throwApiError(res, `Failed to fetch person profile (${res.status})`);
  }
  const raw = (await res.json()) as Record<string, unknown>;
  return {
    id: String(raw._id ?? raw.id ?? personId),
    name: String(raw.name ?? "Unknown"),
    email: String(raw.email ?? "N/A"),
    phone: String(raw.phone ?? "N/A"),
    address: String(raw.address ?? "N/A"),
    status: String(raw.status ?? "Active"),
    imageUrl:
      typeof raw.imageUrl === "string" && raw.imageUrl ? raw.imageUrl : null,
    documentUrl:
      typeof raw.documentUrl === "string" && raw.documentUrl
        ? raw.documentUrl
        : null,
    joinDate:
      typeof raw.joinDate === "string"
        ? raw.joinDate
        : typeof raw.createdAt === "string"
          ? raw.createdAt
          : null,
    membershipPlan:
      typeof raw.membershipPlan === "string" ? raw.membershipPlan : null,
    totalCheckIns:
      raw.totalCheckIns !== undefined ? Number(raw.totalCheckIns) : 0,
    specialization:
      typeof raw.specialization === "string" ? raw.specialization : null,
    role: typeof raw.role === "string" ? raw.role : null,
    shift: typeof raw.shift === "string" ? raw.shift : null,
  };
}

export async function suspendGymOwnerApi(
  gymId: string,
  reason?: string,
): Promise<{ emailSent: boolean; message: string }> {
  const res = await apiFetch(
    `/superadmin/gyms/${encodeURIComponent(gymId)}/suspend`,
    {
      method: "PUT",
      body: JSON.stringify(reason ? { reason } : {}),
    },
  );
  if (!res.ok) {
    await throwApiError(res, `Failed to suspend gym (${res.status})`);
  }
  const data = (await res.json().catch(() => ({}))) as {
    emailSent?: boolean;
    message?: string;
  };
  return {
    emailSent: Boolean(data.emailSent),
    message: data.message || "Gym owner account suspended.",
  };
}

export async function reactivateGymOwnerApi(
  gymId: string,
): Promise<{ emailSent: boolean; message: string }> {
  const res = await apiFetch(
    `/superadmin/gyms/${encodeURIComponent(gymId)}/reactivate`,
    {
      method: "PUT",
      body: JSON.stringify({}),
    },
  );
  if (!res.ok) {
    await throwApiError(res, `Failed to revoke suspension (${res.status})`);
  }
  const data = (await res.json().catch(() => ({}))) as {
    emailSent?: boolean;
    message?: string;
  };
  return {
    emailSent: Boolean(data.emailSent),
    message: data.message || "Gym owner suspension revoked.",
  };
}

export async function fetchSuperadminFinance(): Promise<SuperadminFinanceData> {
  const res = await apiFetch("/superadmin/finance");
  if (!res.ok) {
    await throwApiError(res, `Failed to fetch finance stats (${res.status})`);
  }
  const raw = (await res.json()) as Record<string, unknown>;
  const rawPayments = Array.isArray(raw.recentPayments)
    ? raw.recentPayments
    : [];
  const rawInvoices = Array.isArray(raw.invoices) ? raw.invoices : [];
  const rawTrx = Array.isArray(raw.transactions) ? raw.transactions : [];

  return {
    recentPayments: rawPayments.map((item) => {
      const p = item as Record<string, unknown>;
      return {
        id: String(p.id ?? p._id ?? ""),
        gymName: String(p.gymName ?? "Unknown Gym"),
        ownerName:
          typeof p.ownerName === "string" && p.ownerName
            ? p.ownerName
            : undefined,
        plan: String(p.plan ?? "Basic"),
        amount: Number(p.amount ?? 0),
        date: String(p.date ?? ""),
        status: String(p.status ?? "Completed"),
        paymentMethod:
          typeof p.paymentMethod === "string" ? p.paymentMethod : undefined,
      };
    }),
    invoices: rawInvoices.map((item) => {
      const inv = item as Record<string, unknown>;
      return {
        id: String(inv.id ?? inv._id ?? ""),
        gymName: String(inv.gymName ?? "Unknown Gym"),
        ownerName: String(inv.ownerName ?? "Gym Owner"),
        ownerEmail:
          typeof inv.ownerEmail === "string" ? inv.ownerEmail : undefined,
        plan: typeof inv.plan === "string" ? inv.plan : undefined,
        amount: Number(inv.amount ?? 0),
        issueDate: String(inv.issueDate ?? ""),
        dueDate: String(inv.dueDate ?? ""),
        status: String(inv.status ?? "Paid"),
      };
    }),
    transactions: rawTrx.map((item) => {
      const trx = item as Record<string, unknown>;
      return {
        id: String(trx.id ?? trx._id ?? ""),
        gymName: String(trx.gymName ?? "Unknown Gym"),
        amount: Number(trx.amount ?? 0),
        date: String(trx.date ?? ""),
        paymentMethod: String(trx.paymentMethod ?? "Credit Card"),
        type: String(trx.type ?? "Subscription"),
        status: String(trx.status ?? "Success"),
      };
    }),
  };
}

export async function fetchSuperadminReportData(
  type: string,
  range: string,
): Promise<Array<Record<string, unknown>>> {
  const params = new URLSearchParams({ type, range });
  const res = await apiFetch(`/superadmin/reports?${params.toString()}`);
  if (!res.ok) {
    await throwApiError(res, `Failed to fetch report (${res.status})`);
  }
  const data = (await res.json().catch(() => [])) as Array<
    Record<string, unknown>
  >;
  return Array.isArray(data) ? data : [];
}

function mapSupportMessage(
  raw: Record<string, unknown>,
  ownerName: string,
): SupportChatMessage {
  const isFromAdmin = raw.senderRole === "superadmin";
  return {
    id: String(raw._id ?? raw.id ?? ""),
    senderName: isFromAdmin ? "Superadmin" : ownerName,
    message: String(raw.message ?? ""),
    timestamp: String(raw.createdAt ?? new Date().toISOString()),
    isFromAdmin,
    isRead: raw.isRead !== undefined ? Boolean(raw.isRead) : true,
  };
}

export async function fetchSupportTickets(): Promise<SupportTicket[]> {
  const res = await apiFetch("/support/suspensions");
  if (!res.ok) {
    await throwApiError(res, `Failed to load support tickets (${res.status})`);
  }

  const users = (await res.json().catch(() => [])) as Array<
    Record<string, unknown>
  >;
  if (!Array.isArray(users)) return [];

  const tickets = await Promise.all(
    users
      .filter((u) => typeof u.suspensionId === "string" && u.suspensionId)
      .map(async (u) => {
        const suspensionId = String(u.suspensionId);
        const ownerName = String(u.name ?? "Gym Owner");
        const msgRes = await apiFetch(
          `/support/suspensions/${encodeURIComponent(suspensionId)}`,
        );
        const rawMsgs = msgRes.ok
          ? ((await msgRes.json().catch(() => [])) as Array<
              Record<string, unknown>
            >)
          : [];

        return {
          id: suspensionId,
          gymOwnerName: ownerName,
          gymName: String(u.gymName ?? "Suspended Account"),
          gymId: u.gymId ? String(u.gymId) : null,
          issueType: "Account Suspension",
          status: "open" as const,
          messages: Array.isArray(rawMsgs)
            ? rawMsgs.map((m) => mapSupportMessage(m, ownerName))
            : [],
        };
      }),
  );

  return tickets;
}

export async function sendSupportTicketMessage(
  suspensionId: string,
  message: string,
): Promise<SupportChatMessage> {
  const res = await apiFetch(
    `/support/suspensions/${encodeURIComponent(suspensionId)}`,
    {
      method: "POST",
      body: JSON.stringify({ message }),
    },
  );
  if (!res.ok) {
    await throwApiError(res, `Failed to send reply (${res.status})`);
  }
  const data = (await res.json()) as Record<string, unknown>;
  return mapSupportMessage(data, "Superadmin");
}

export async function markSupportTicketRead(suspensionId: string): Promise<void> {
  if (!suspensionId) return;
  await apiFetch(
    `/support/suspensions/${encodeURIComponent(suspensionId)}/read`,
    {
      method: "PUT",
      body: JSON.stringify({}),
    },
  );
}

export async function clearSupportTicketChat(
  suspensionId: string,
): Promise<void> {
  const res = await apiFetch(
    `/support/suspensions/${encodeURIComponent(suspensionId)}/messages`,
    { method: "DELETE" },
  );
  if (!res.ok) {
    await throwApiError(res, `Failed to clear chat (${res.status})`);
  }
}

export async function fetchBroadcastGymOwners(): Promise<BroadcastGymOwner[]> {
  const res = await apiFetch("/superadmin/gym-owners");
  if (!res.ok) {
    await throwApiError(res, `Failed to load gym owners (${res.status})`);
  }
  const data = (await res.json().catch(() => [])) as Array<
    Record<string, unknown>
  >;
  if (!Array.isArray(data)) return [];
  return data.map((row) => ({
    id: String(row.id ?? row._id ?? ""),
    ownerName: String(row.ownerName ?? ""),
    gymName: String(row.gymName ?? ""),
    status: String(row.status ?? "active"),
  }));
}

export async function sendSuperadminBroadcast(params: {
  subject: string;
  message: string;
  recipientIds: string[];
}): Promise<BroadcastHistoryItem> {
  const res = await apiFetch("/superadmin/broadcast", {
    method: "POST",
    body: JSON.stringify(params),
  });
  if (!res.ok) {
    await throwApiError(res, `Failed to send broadcast (${res.status})`);
  }
  const b = (await res.json()) as Record<string, unknown>;
  return {
    id: String(b._id ?? b.id ?? ""),
    subject: String(b.subject ?? params.subject),
    message: String(b.message ?? params.message),
    sentAt: String(b.createdAt ?? new Date().toISOString()),
    recipients: Array.isArray(b.recipients)
      ? b.recipients.map((r) => String(r))
      : params.recipientIds,
  };
}

export async function fetchBroadcastHistory(): Promise<BroadcastHistoryItem[]> {
  const res = await apiFetch("/superadmin/broadcasts");
  if (!res.ok) {
    await throwApiError(res, `Failed to fetch broadcast history (${res.status})`);
  }
  const data = (await res.json().catch(() => [])) as Array<
    Record<string, unknown>
  >;
  if (!Array.isArray(data)) return [];
  return data.map((b) => ({
    id: String(b._id ?? b.id ?? ""),
    subject: String(b.subject ?? ""),
    message: String(b.message ?? ""),
    sentAt: String(b.createdAt ?? new Date().toISOString()),
    recipients: Array.isArray(b.recipients)
      ? b.recipients.map((r) => String(r))
      : [],
  }));
}

export async function fetchBroadcastStatus(
  broadcastId: string,
): Promise<BroadcastStatusItem[]> {
  const res = await apiFetch(
    `/superadmin/broadcasts/${encodeURIComponent(broadcastId)}/status`,
  );
  if (!res.ok) {
    await throwApiError(res, `Failed to fetch broadcast status (${res.status})`);
  }
  const data = (await res.json().catch(() => [])) as Array<
    Record<string, unknown>
  >;
  if (!Array.isArray(data)) return [];
  return data.map((s) => ({
    userId: String(s.userId ?? ""),
    ownerName: String(s.ownerName ?? ""),
    gymName: String(s.gymName ?? ""),
    isRead: Boolean(s.isRead),
    readAt: typeof s.readAt === "string" ? s.readAt : null,
  }));
}

export async function updateSuperadminSettingsApi(
  settings: Partial<SuperadminSettings>,
): Promise<SuperadminSettings> {
  const res = await apiFetch("/superadmin/settings", {
    method: "PUT",
    body: JSON.stringify(settings),
  });
  const body = (await res.json().catch(() => ({}))) as {
    message?: string;
    settings?: Record<string, unknown>;
  };
  if (!res.ok) {
    throw new Error(
      body.message ?? `Failed to save settings (${res.status})`,
    );
  }
  const s = body.settings ?? {};
  return {
    pushNotifications:
      typeof s.pushNotifications === "boolean"
        ? s.pushNotifications
        : settings.pushNotifications ?? true,
    systemAlerts:
      typeof s.systemAlerts === "boolean"
        ? s.systemAlerts
        : settings.systemAlerts ?? true,
    newGymSignups:
      typeof s.newGymSignups === "boolean"
        ? s.newGymSignups
        : settings.newGymSignups ?? true,
    paymentReceived:
      typeof s.paymentReceived === "boolean"
        ? s.paymentReceived
        : settings.paymentReceived ?? true,
    paymentFailures:
      typeof s.paymentFailures === "boolean"
        ? s.paymentFailures
        : settings.paymentFailures ?? true,
    twoFactorEnabled:
      typeof s.twoFactorEnabled === "boolean"
        ? s.twoFactorEnabled
        : settings.twoFactorEnabled ?? false,
  };
}

export async function setup2FAApi(): Promise<TwoFactorSetupResponse> {
  const res = await apiFetch("/auth/2fa/setup", {
    method: "POST",
    body: JSON.stringify({ method: "app" }),
  });
  const body = (await res.json().catch(() => ({}))) as {
    message?: string;
    qrCodeUrl?: string;
    secret?: string;
  };
  if (!res.ok) {
    throw new Error(body.message ?? `Failed to start 2FA setup (${res.status})`);
  }
  return {
    qrCodeUrl: String(body.qrCodeUrl ?? ""),
    secret: String(body.secret ?? ""),
  };
}

export async function verify2FASetupApi(code: string): Promise<void> {
  const res = await apiFetch("/auth/2fa/verify-setup", {
    method: "POST",
    body: JSON.stringify({ code }),
  });
  const body = (await res.json().catch(() => ({}))) as { message?: string };
  if (!res.ok) {
    throw new Error(body.message ?? `Failed to verify 2FA (${res.status})`);
  }
}

export async function disable2FAApi(
  method: "password" | "otp",
  code: string,
): Promise<void> {
  const res = await apiFetch("/auth/2fa/disable", {
    method: "POST",
    body: JSON.stringify({ method, code }),
  });
  const body = (await res.json().catch(() => ({}))) as { message?: string };
  if (!res.ok) {
    throw new Error(body.message ?? `Failed to disable 2FA (${res.status})`);
  }
}

export async function fetchActiveSessionsApi(): Promise<ActiveSessionItem[]> {
  const res = await apiFetch("/auth/sessions");
  if (!res.ok) {
    await throwApiError(res, `Failed to fetch active sessions (${res.status})`);
  }
  const data = (await res.json().catch(() => [])) as Array<
    Record<string, unknown>
  >;
  if (!Array.isArray(data)) return [];
  return data.map((s) => ({
    id: String(s._id ?? s.id ?? ""),
    userAgent: String(s.userAgent ?? "Unknown Device"),
    ipAddress: String(s.ipAddress ?? "Unknown IP"),
    lastActive: typeof s.lastActive === "string" ? s.lastActive : null,
  }));
}

export async function revokeSessionApi(sessionId: string): Promise<void> {
  const res = await apiFetch(
    `/auth/sessions/${encodeURIComponent(sessionId)}`,
    { method: "DELETE" },
  );
  const body = (await res.json().catch(() => ({}))) as { message?: string };
  if (!res.ok) {
    throw new Error(body.message ?? `Failed to revoke session (${res.status})`);
  }
}

export async function fetchSuperadminNotifications(): Promise<
  SuperadminNotification[]
> {
  const res = await apiFetch("/notifications");
  if (!res.ok) return [];
  const data = (await res.json().catch(() => [])) as Array<
    Record<string, unknown>
  >;
  if (!Array.isArray(data)) return [];
  return data.map((n) => ({
    id: String(n._id ?? n.id ?? ""),
    title: String(n.title ?? ""),
    message: String(n.message ?? ""),
    timestamp: String(n.createdAt ?? n.timestamp ?? new Date().toISOString()),
    isRead: Boolean(n.isRead),
    type:
      n.type === "registration" ||
      n.type === "payment" ||
      n.type === "support" ||
      n.type === "system"
        ? n.type
        : "system",
    route: typeof n.route === "string" ? n.route : null,
  }));
}

export async function markSuperadminNotificationRead(id: string): Promise<void> {
  if (!id) return;
  await apiFetch(`/notifications/${id}/read`, {
    method: "PUT",
    body: JSON.stringify({}),
  });
}

export async function markAllSuperadminNotificationsRead(): Promise<void> {
  await apiFetch("/notifications/read-all", {
    method: "PUT",
    body: JSON.stringify({}),
  });
}

export async function fetchSuperadminEvents(): Promise<SuperadminEvent[]> {
  const res = await apiFetch("/events");
  if (!res.ok) return [];
  const data = (await res.json().catch(() => [])) as Array<
    Record<string, unknown>
  >;
  if (!Array.isArray(data)) return [];
  return data.map((ev) => ({
    id: String(ev._id ?? ev.id ?? ""),
    title: String(ev.title ?? ""),
    description: String(ev.description ?? ""),
    date: String(ev.date ?? new Date().toISOString()),
    color: String(ev.color ?? "#3B82F6"),
  }));
}

export async function createSuperadminEvent(
  title: string,
  description: string,
  date: string,
  color = "#3B82F6",
): Promise<SuperadminEvent> {
  const res = await apiFetch("/events", {
    method: "POST",
    body: JSON.stringify({ title, description, date, color }),
  });
  if (!res.ok) {
    await throwApiError(res, `Failed to create event (${res.status})`);
  }
  const ev = (await res.json()) as Record<string, unknown>;
  return {
    id: String(ev._id ?? ev.id ?? Date.now()),
    title: String(ev.title ?? title),
    description: String(ev.description ?? description),
    date: String(ev.date ?? date),
    color: String(ev.color ?? color),
  };
}

export async function deleteSuperadminEvent(id: string): Promise<void> {
  if (!id) return;
  await apiFetch(`/events/${id}`, { method: "DELETE" });
}

export async function updateSuperadminProfileApi(payload: {
  fullName: string;
  email: string;
  phone: string;
}): Promise<Partial<SuperadminProfile>> {
  const res = await apiFetch("/auth/profile", {
    method: "PUT",
    body: JSON.stringify({
      name: payload.fullName,
      email: payload.email,
      phone: payload.phone,
    }),
  });
  const body = (await res.json().catch(() => ({}))) as {
    message?: string;
    user?: Record<string, unknown>;
  };
  if (!res.ok) {
    throw new Error(
      body.message ?? `Failed to update profile (${res.status})`,
    );
  }
  const u = body.user ?? {};
  return {
    fullName: typeof u.name === "string" ? u.name : payload.fullName,
    email: typeof u.email === "string" ? u.email : payload.email,
    phone: typeof u.phone === "string" ? u.phone : payload.phone,
  };
}

export async function updateSuperadminPasswordApi(payload: {
  currentPassword: string;
  newPassword: string;
}): Promise<void> {
  const res = await apiFetch("/auth/password", {
    method: "PUT",
    body: JSON.stringify(payload),
  });
  const body = (await res.json().catch(() => ({}))) as { message?: string };
  if (!res.ok) {
    throw new Error(
      body.message ?? `Failed to update password (${res.status})`,
    );
  }
}

export async function uploadSuperadminAvatarApi(
  blob: Blob,
): Promise<string | null> {
  const formData = new FormData();
  formData.append("profileImage", blob, "avatar.png");

  const res = await apiFetch("/auth/profile-image", {
    method: "PUT",
    body: formData,
  });
  const body = (await res.json().catch(() => ({}))) as {
    message?: string;
    profileImage?: string | null;
    user?: { profileImage?: string | null };
  };
  if (!res.ok) {
    throw new Error(
      body.message ?? `Failed to upload profile picture (${res.status})`,
    );
  }
  return body.profileImage ?? body.user?.profileImage ?? null;
}

export async function deleteSuperadminAvatarApi(): Promise<void> {
  const res = await apiFetch("/auth/profile-image", {
    method: "DELETE",
  });
  const body = (await res.json().catch(() => ({}))) as { message?: string };
  if (!res.ok) {
    throw new Error(
      body.message ?? `Failed to remove profile picture (${res.status})`,
    );
  }
}
