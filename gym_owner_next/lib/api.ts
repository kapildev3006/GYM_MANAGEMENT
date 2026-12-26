import { env } from "./env";
import type {
  DashboardData,
  EventItem,
  NotificationItem,
  SearchEntity,
  UserData,
} from "@/types/dashboard";

import type { Member, PlanOption, TrainerOption } from "@/types/member";
import type { Trainer } from "@/types/trainer";
import type { Staff } from "@/types/staff";
import type { MembershipPlan, PlanFormInput } from "@/types/plan";
import type { AttendanceRecord, AttendanceRole } from "@/types/attendance";
import type {
  PaymentFormInput,
  PaymentMethod,
  PaymentRecord,
  PaymentStatus,
} from "@/types/payment";
import type {
  ExpenseFormInput,
  ExpenseRecord,
  ExpenseStatus,
} from "@/types/expense";
import type { InventoryFormInput, InventoryItem } from "@/types/inventory";
import type {
  Equipment,
  EquipmentFormInput,
  EquipmentStatus,
} from "@/types/equipment";
import type { SupportChatMember, SupportMessage } from "@/types/support";
import type {
  BroadcastDetails,
  BroadcastItem,
  BroadcastReceipt,
  SendBroadcastInput,
} from "@/types/broadcast";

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

function mapMember(raw: Record<string, unknown>): Member {
  return {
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
  };
}

export async function fetchMembers(): Promise<Member[]> {
  const res = await apiFetch("/members", { cache: "no-store" });
  if (!res.ok) await throwApiError(res, `Failed to fetch members (${res.status})`);
  const data = (await res.json()) as Array<Record<string, unknown>>;
  return Array.isArray(data) ? data.map(mapMember) : [];
}

export async function createMember(member: Omit<Member, "id">): Promise<Member> {
  const payload = {
    name: member.name,
    email: member.email,
    phone: member.phone,
    membershipPlan: member.membershipPlan,
    status: member.status,
    joinDate: member.joinDate,
    expiryDate: member.expiryDate,
    totalCheckIns: member.totalCheckIns,
    address: member.address,
    ...(member.imageUrl ? { imageUrl: member.imageUrl } : {}),
    ...(member.dob ? { dob: member.dob } : {}),
    ...(member.documentUrl ? { documentUrl: member.documentUrl } : {}),
    ...(member.trainerId ? { trainerId: member.trainerId } : {}),
  };

  const res = await apiFetch("/members", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  if (!res.ok) await throwApiError(res, `Failed to create member (${res.status})`);
  return mapMember((await res.json()) as Record<string, unknown>);
}

export async function updateMemberApi(member: Member): Promise<Member> {
  const payload = {
    _id: member.id,
    name: member.name,
    email: member.email,
    phone: member.phone,
    membershipPlan: member.membershipPlan,
    status: member.status,
    joinDate: member.joinDate,
    expiryDate: member.expiryDate,
    totalCheckIns: member.totalCheckIns,
    address: member.address,
    imageUrl: member.imageUrl ?? "",
    ...(member.dob ? { dob: member.dob } : {}),
    documentUrl: member.documentUrl ?? "",
    trainerId: member.trainerId ?? null,
  };

  const res = await apiFetch(`/members/${member.id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
  if (!res.ok) await throwApiError(res, `Failed to update member (${res.status})`);
  return mapMember((await res.json()) as Record<string, unknown>);
}

export async function deleteMemberApi(id: string): Promise<void> {
  const res = await apiFetch(`/members/${id}`, { method: "DELETE" });
  if (!res.ok) await throwApiError(res, `Failed to delete member (${res.status})`);
}

export async function suspendMemberApi(
  id: string,
  reason?: string,
): Promise<{ member: Member; emailSent: boolean; message: string }> {
  const res = await apiFetch(`/members/${encodeURIComponent(id)}/suspend`, {
    method: "PUT",
    body: JSON.stringify(reason ? { reason } : {}),
  });
  if (!res.ok) {
    await throwApiError(res, `Failed to suspend member (${res.status})`);
  }
  const data = (await res.json()) as {
    member?: Record<string, unknown>;
    emailSent?: boolean;
    message?: string;
  };
  return {
    member: mapMember(data.member ?? {}),
    emailSent: Boolean(data.emailSent),
    message: String(data.message ?? "Member account suspended."),
  };
}

export async function reactivateMemberApi(
  id: string,
): Promise<{ member: Member; emailSent: boolean; message: string }> {
  const res = await apiFetch(`/members/${encodeURIComponent(id)}/reactivate`, {
    method: "PUT",
    body: JSON.stringify({}),
  });
  if (!res.ok) {
    await throwApiError(res, `Failed to revoke suspension (${res.status})`);
  }
  const data = (await res.json()) as {
    member?: Record<string, unknown>;
    emailSent?: boolean;
    message?: string;
  };
  return {
    member: mapMember(data.member ?? {}),
    emailSent: Boolean(data.emailSent),
    message: String(data.message ?? "Member suspension revoked."),
  };
}

export async function fetchPlansOptions(): Promise<PlanOption[]> {
  const res = await apiFetch("/plans", { cache: "no-store" });
  if (!res.ok) return [];
  const list = (await res.json()) as Array<Record<string, unknown>>;
  return Array.isArray(list)
    ? list.map((p) => ({
        id: String(p._id ?? p.id ?? ""),
        name: String(p.name ?? ""),
        price: p.price !== undefined ? Number(p.price) : undefined,
        duration: p.duration ? String(p.duration) : undefined,
      }))
    : [];
}

export async function fetchTrainersOptions(): Promise<TrainerOption[]> {
  const res = await apiFetch("/trainers", { cache: "no-store" });
  if (!res.ok) return [];
  const list = (await res.json()) as Array<Record<string, unknown>>;
  return Array.isArray(list)
    ? list.map((t) => ({
        id: String(t._id ?? t.id ?? ""),
        name: String(t.name ?? ""),
        specialization: t.specialization ? String(t.specialization) : undefined,
      }))
    : [];
}

export async function uploadMemberFile(file: File): Promise<string | null> {
  const form = new FormData();
  form.append("file", file);

  const res = await apiFetch("/upload", {
    method: "POST",
    body: form,
  });
  if (!res.ok) await throwApiError(res, `Upload failed (${res.status})`);
  const data = (await res.json()) as { url?: string };
  if (!data.url) return null;
  return data.url.startsWith("/") ? `${env.socketUrl}${data.url}` : data.url;
}

export async function deleteMemberFile(url: string): Promise<void> {
  if (!url) return;
  await apiFetch(`/upload?url=${encodeURIComponent(url)}`, {
    method: "DELETE",
  });
}

function mapTrainer(raw: Record<string, unknown>): Trainer {
  return {
    id: String(raw._id ?? raw.id ?? ""),
    name: String(raw.name ?? ""),
    specialization: String(raw.specialization ?? ""),
    assignedMembers: Number(raw.assignedMembers ?? 0),
    rating: Number(raw.rating ?? 0),
    dob: raw.dob ? String(raw.dob) : null,
    imageUrl: raw.imageUrl ? String(raw.imageUrl) : null,
    email: String(raw.email ?? ""),
    phone: String(raw.phone ?? ""),
    experienceYears: Number(raw.experienceYears ?? 0),
    about: String(raw.about ?? ""),
    certificates: Array.isArray(raw.certificates)
      ? raw.certificates.map((c) => String(c)).filter(Boolean)
      : [],
  };
}

export async function fetchTrainers(): Promise<Trainer[]> {
  const res = await apiFetch("/trainers", { cache: "no-store" });
  if (!res.ok) await throwApiError(res, `Failed to fetch trainers (${res.status})`);
  const data = (await res.json()) as Array<Record<string, unknown>>;
  return Array.isArray(data) ? data.map(mapTrainer) : [];
}

export async function createTrainer(trainer: Omit<Trainer, "id">): Promise<Trainer> {
  const payload = {
    name: trainer.name,
    specialization: trainer.specialization,
    assignedMembers: trainer.assignedMembers,
    rating: trainer.rating,
    email: trainer.email,
    phone: trainer.phone,
    experienceYears: trainer.experienceYears,
    about: trainer.about,
    certificates: trainer.certificates,
    ...(trainer.dob ? { dob: trainer.dob } : {}),
    ...(trainer.imageUrl ? { imageUrl: trainer.imageUrl } : {}),
  };

  const res = await apiFetch("/trainers", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  if (!res.ok) await throwApiError(res, `Failed to create trainer (${res.status})`);
  return mapTrainer((await res.json()) as Record<string, unknown>);
}

export async function updateTrainerApi(trainer: Trainer): Promise<Trainer> {
  const payload = {
    _id: trainer.id,
    name: trainer.name,
    specialization: trainer.specialization,
    assignedMembers: trainer.assignedMembers,
    rating: trainer.rating,
    email: trainer.email,
    phone: trainer.phone,
    experienceYears: trainer.experienceYears,
    about: trainer.about,
    certificates: trainer.certificates,
    ...(trainer.dob ? { dob: trainer.dob } : {}),
    imageUrl: trainer.imageUrl ?? "",
  };

  const res = await apiFetch(`/trainers/${trainer.id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
  if (!res.ok) await throwApiError(res, `Failed to update trainer (${res.status})`);
  return mapTrainer((await res.json()) as Record<string, unknown>);
}

export async function deleteTrainerApi(id: string): Promise<void> {
  const res = await apiFetch(`/trainers/${id}`, { method: "DELETE" });
  if (!res.ok) await throwApiError(res, `Failed to delete trainer (${res.status})`);
}

function mapStaff(raw: Record<string, unknown>): Staff {
  return {
    id: String(raw._id ?? raw.id ?? ""),
    name: String(raw.name ?? ""),
    role: String(raw.role ?? ""),
    shift: String(raw.shift ?? ""),
    phone: String(raw.phone ?? ""),
    email: String(raw.email ?? ""),
    dob: raw.dob ? String(raw.dob) : null,
    imageUrl: raw.imageUrl ? String(raw.imageUrl) : null,
    idProofUrl: raw.idProofUrl ? String(raw.idProofUrl) : null,
  };
}

export async function fetchStaff(): Promise<Staff[]> {
  const res = await apiFetch("/staff", { cache: "no-store" });
  if (!res.ok) await throwApiError(res, `Failed to fetch staff (${res.status})`);
  const data = (await res.json()) as Array<Record<string, unknown>>;
  return Array.isArray(data) ? data.map(mapStaff) : [];
}

export async function createStaff(staff: Omit<Staff, "id">): Promise<Staff> {
  const payload = {
    name: staff.name,
    role: staff.role,
    shift: staff.shift,
    phone: staff.phone,
    email: staff.email,
    ...(staff.dob ? { dob: staff.dob } : {}),
    ...(staff.imageUrl ? { imageUrl: staff.imageUrl } : {}),
    ...(staff.idProofUrl ? { idProofUrl: staff.idProofUrl } : {}),
  };

  const res = await apiFetch("/staff", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  if (!res.ok) await throwApiError(res, `Failed to create staff (${res.status})`);
  return mapStaff((await res.json()) as Record<string, unknown>);
}

export async function updateStaffApi(staff: Staff): Promise<Staff> {
  const payload = {
    _id: staff.id,
    name: staff.name,
    role: staff.role,
    shift: staff.shift,
    phone: staff.phone,
    email: staff.email,
    ...(staff.dob ? { dob: staff.dob } : {}),
    imageUrl: staff.imageUrl ?? "",
    idProofUrl: staff.idProofUrl ?? "",
  };

  const res = await apiFetch(`/staff/${staff.id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
  if (!res.ok) await throwApiError(res, `Failed to update staff (${res.status})`);
  return mapStaff((await res.json()) as Record<string, unknown>);
}

export async function deleteStaffApi(id: string): Promise<void> {
  const res = await apiFetch(`/staff/${id}`, { method: "DELETE" });
  if (!res.ok) await throwApiError(res, `Failed to delete staff (${res.status})`);
}

function mapPlan(raw: Record<string, unknown>): MembershipPlan {
  const rawPrice = Number(raw.price ?? 0);
  const rawDiscount =
    raw.discountPrice !== undefined &&
    raw.discountPrice !== null &&
    raw.discountPrice !== ""
      ? Number(raw.discountPrice)
      : undefined;

  return {
    id: String(raw._id ?? raw.id ?? ""),
    name: String(raw.name ?? ""),
    price: Number.isFinite(rawPrice) ? rawPrice : 0,
    discountPrice:
      rawDiscount !== undefined && Number.isFinite(rawDiscount)
        ? rawDiscount
        : undefined,
    duration: String(raw.duration ?? ""),
    features: Array.isArray(raw.features) ? raw.features.map(String) : [],
    colorHex: String(raw.colorHex ?? "#CFFF50"),
    currencySymbol: String(raw.currencySymbol ?? "₹"),
    isActive: raw.isActive !== false,
  };
}

export async function fetchPlans(): Promise<MembershipPlan[]> {
  const res = await apiFetch("/plans", { cache: "no-store" });
  if (!res.ok) await throwApiError(res, `Plans request failed with status ${res.status}`);
  const data = (await res.json()) as unknown;
  const list = Array.isArray(data) ? data : [];
  return list.map((item) => mapPlan(item as Record<string, unknown>));
}

export async function createPlan(plan: PlanFormInput): Promise<MembershipPlan> {
  const payload = {
    name: plan.name,
    price: plan.price,
    ...(plan.discountPrice !== undefined
      ? { discountPrice: plan.discountPrice }
      : {}),
    duration: plan.duration,
    features: plan.features,
    colorHex: plan.colorHex,
    currencySymbol: plan.currencySymbol,
    isActive: plan.isActive,
  };

  const res = await apiFetch("/plans", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  if (!res.ok) await throwApiError(res, `Failed to create plan (${res.status})`);
  const data = (await res.json()) as Record<string, unknown>;
  return mapPlan(data);
}

export async function updatePlanApi(
  plan: MembershipPlan,
): Promise<MembershipPlan> {
  const payload = {
    _id: plan.id,
    name: plan.name,
    price: plan.price,
    discountPrice: plan.discountPrice ?? null,
    duration: plan.duration,
    features: plan.features,
    colorHex: plan.colorHex,
    currencySymbol: plan.currencySymbol,
    isActive: plan.isActive,
  };

  const res = await apiFetch(`/plans/${plan.id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
  if (!res.ok) await throwApiError(res, `Failed to update plan (${res.status})`);
  const data = (await res.json()) as Record<string, unknown>;
  return mapPlan(data);
}

export async function deletePlanApi(id: string): Promise<void> {
  const res = await apiFetch(`/plans/${id}`, { method: "DELETE" });
  if (!res.ok) await throwApiError(res, `Failed to delete plan (${res.status})`);
}

export async function fetchDashboardStats(): Promise<DashboardData> {
  const res = await apiFetch("/dashboard/stats", { cache: "no-store" });
  if (!res.ok) {
    await throwApiError(res, `Failed to fetch dashboard stats (${res.status})`);
  }
  return res.json();
}

export async function fetchCurrentUser(): Promise<UserData | null> {
  const res = await apiFetch("/auth/me", { cache: "no-store" });
  if (!res.ok) return null;
  return res.json();
}

export async function fetchEvents(): Promise<EventItem[]> {
  const res = await apiFetch("/events", { cache: "no-store" });
  if (!res.ok) return [];
  const raw = (await res.json()) as Array<{
    _id?: string;
    id?: string;
    title?: string;
    date?: string;
  }>;
  return raw.map((e) => ({
    id: e._id || e.id || String(Date.now()),
    title: e.title || "",
    date: e.date || "",
  }));
}

export async function createEvent(
  title: string,
  date: string,
): Promise<EventItem | null> {
  const res = await apiFetch("/events", {
    method: "POST",
    body: JSON.stringify({ title, date }),
  });
  if (!res.ok) return null;
  const e = (await res.json()) as {
    _id?: string;
    id?: string;
    title?: string;
    date?: string;
  };
  return {
    id: e._id || e.id || String(Date.now()),
    title: e.title || title,
    date: e.date || date,
  };
}

interface RawNotificationDto {
  _id?: string;
  id?: string;
  title?: string;
  message?: string;
  type?: string;
  createdAt?: string;
  timestamp?: string;
  isRead?: boolean;
  targetRoute?: string | null;
  route?: string | null;
}

function mapNotification(n: RawNotificationDto): NotificationItem {
  return {
    id: n._id || n.id || "",
    title: n.title || "Notification",
    message: n.message || "",
    timestamp: n.createdAt || n.timestamp || new Date().toISOString(),
    type: n.type || "System",
    isRead: Boolean(n.isRead),
    targetRoute: n.targetRoute ?? n.route ?? null,
  };
}

export async function fetchNotifications(): Promise<NotificationItem[]> {
  const res = await apiFetch("/notifications", { cache: "no-store" });
  if (!res.ok) return [];
  const raw = (await res.json()) as RawNotificationDto[];
  return Array.isArray(raw) ? raw.map(mapNotification) : [];
}

export async function fetchNotificationsStrict(): Promise<NotificationItem[]> {
  const res = await apiFetch("/notifications", { cache: "no-store" });
  if (!res.ok) {
    await throwApiError(res, `Notifications request failed with status ${res.status}`);
  }
  const raw = (await res.json()) as RawNotificationDto[];
  return Array.isArray(raw) ? raw.map(mapNotification) : [];
}

export async function markNotificationRead(id: string): Promise<void> {
  if (!id) return;
  await apiFetch(`/notifications/${id}/read`, { method: "PUT" });
}

export async function markAllNotificationsRead(): Promise<void> {
  const res = await apiFetch("/notifications/read-all", { method: "PUT" });
  if (!res.ok) {
    await throwApiError(res, `Failed to mark all read (${res.status})`);
  }
}

export async function fetchSearchDirectory(): Promise<SearchEntity[]> {
  const [membersRes, trainersRes, staffRes] = await Promise.allSettled([
    apiFetch("/members", { cache: "no-store" }),
    apiFetch("/trainers", { cache: "no-store" }),
    apiFetch("/staff", { cache: "no-store" }),
  ]);

  const results: SearchEntity[] = [];

  if (membersRes.status === "fulfilled" && membersRes.value.ok) {
    const list = (await membersRes.value.json()) as Array<{
      _id?: string;
      id?: string;
      name?: string;
    }>;
    for (const m of list) {
      if (m.name) {
        results.push({
          id: m._id || m.id || m.name,
          name: m.name,
          kind: "Member",
          route: "/members",
        });
      }
    }
  }

  if (trainersRes.status === "fulfilled" && trainersRes.value.ok) {
    const list = (await trainersRes.value.json()) as Array<{
      _id?: string;
      id?: string;
      name?: string;
    }>;
    for (const t of list) {
      const id = t._id || t.id || "";
      if (t.name && id) {
        results.push({
          id,
          name: t.name,
          kind: "Trainer",
          route: `/trainer-details/${id}`,
        });
      }
    }
  }

  if (staffRes.status === "fulfilled" && staffRes.value.ok) {
    const list = (await staffRes.value.json()) as Array<{
      _id?: string;
      id?: string;
      name?: string;
    }>;
    for (const s of list) {
      if (s.name) {
        results.push({
          id: s._id || s.id || s.name,
          name: s.name,
          kind: "Staff",
          route: "/staff",
        });
      }
    }
  }

  return results;
}

function mapAttendanceRecord(raw: Record<string, unknown>): AttendanceRecord {
  const rawStatus = String(raw.status ?? "Absent");
  const status =
    rawStatus === "Present" || rawStatus === "Late" || rawStatus === "Absent"
      ? rawStatus
      : "Absent";

  const rawRole = raw.role ? String(raw.role) : undefined;
  const role =
    rawRole === "Member" || rawRole === "Staff" || rawRole === "Trainer"
      ? rawRole
      : undefined;

  return {
    id: String(raw._id ?? raw.id ?? ""),
    personId: String(raw.personId ?? raw.memberId ?? ""),
    role,
    date: String(raw.date ?? new Date().toISOString()),
    checkInTime: raw.checkInTime ? String(raw.checkInTime) : null,
    status,
  };
}

export async function fetchAttendance(
  dateStr: string,
): Promise<AttendanceRecord[]> {
  const res = await apiFetch(
    `/attendance?date=${encodeURIComponent(dateStr)}`,
    { cache: "no-store" },
  );
  if (!res.ok) {
    await throwApiError(res, `Attendance request failed with status ${res.status}`);
  }
  const data = (await res.json()) as unknown;
  const list = Array.isArray(data) ? data : [];
  return list.map((item) => mapAttendanceRecord(item as Record<string, unknown>));
}

export async function markAttendanceApi(params: {
  personId: string;
  role: AttendanceRole;
  date: string;
  status: "Present" | "Absent";
}): Promise<AttendanceRecord> {
  const res = await apiFetch("/attendance", {
    method: "POST",
    body: JSON.stringify(params),
  });
  if (!res.ok) {
    await throwApiError(res, `Failed to mark attendance (${res.status})`);
  }
  const data = (await res.json()) as Record<string, unknown>;
  return mapAttendanceRecord(data);
}

function mapPayment(raw: Record<string, unknown>): PaymentRecord {
  const rawMethod = String(raw.paymentMethod ?? "Cash");
  const paymentMethod: PaymentMethod =
    rawMethod === "Cash" ||
    rawMethod === "Card" ||
    rawMethod === "UPI" ||
    rawMethod === "Bank Transfer"
      ? rawMethod
      : "Cash";

  const rawStatus = String(raw.status ?? "Completed");
  const status: PaymentStatus =
    rawStatus === "Completed" ||
    rawStatus === "Pending" ||
    rawStatus === "Failed"
      ? rawStatus
      : "Completed";

  const parsedAmount = Number(raw.amount ?? 0);

  return {
    id: String(raw._id ?? raw.id ?? ""),
    memberId: String(raw.memberId ?? ""),
    amount: Number.isFinite(parsedAmount) ? parsedAmount : 0,
    currency: String(raw.currency ?? "₹"),
    date: String(raw.date ?? new Date().toISOString()),
    createdAt: raw.createdAt ? String(raw.createdAt) : undefined,
    paymentMethod,
    status,
    description: raw.description ? String(raw.description) : undefined,
  };
}

export async function fetchPayments(): Promise<PaymentRecord[]> {
  const res = await apiFetch("/payments", { cache: "no-store" });
  if (!res.ok) {
    await throwApiError(res, `Payments request failed with status ${res.status}`);
  }
  const data = (await res.json()) as unknown;
  const list = Array.isArray(data) ? data : [];
  return list.map((item) => mapPayment(item as Record<string, unknown>));
}

export async function createPaymentApi(
  payment: PaymentFormInput,
): Promise<PaymentRecord> {
  const res = await apiFetch("/payments", {
    method: "POST",
    body: JSON.stringify(payment),
  });
  if (!res.ok) {
    await throwApiError(res, `Failed to create payment (${res.status})`);
  }
  const data = (await res.json()) as Record<string, unknown>;
  return mapPayment(data);
}

export async function updatePaymentApi(
  payment: PaymentRecord,
): Promise<PaymentRecord> {
  const res = await apiFetch(`/payments/${payment.id}`, {
    method: "PUT",
    body: JSON.stringify({
      _id: payment.id,
      memberId: payment.memberId,
      amount: payment.amount,
      currency: payment.currency,
      date: payment.date,
      paymentMethod: payment.paymentMethod,
      status: payment.status,
      description: payment.description,
    }),
  });
  if (!res.ok) {
    await throwApiError(res, `Failed to update payment (${res.status})`);
  }
  const data = (await res.json()) as Record<string, unknown>;
  return mapPayment(data);
}

export async function deletePaymentApi(id: string): Promise<void> {
  const res = await apiFetch(`/payments/${id}`, { method: "DELETE" });
  if (!res.ok) {
    await throwApiError(res, `Failed to delete payment (${res.status})`);
  }
}

function mapExpense(raw: Record<string, unknown>): ExpenseRecord {
  const rawStatus = String(raw.status ?? "Paid");
  const status: ExpenseStatus = rawStatus === "Pending" ? "Pending" : "Paid";
  const parsedAmount = Number(raw.amount ?? 0);

  return {
    id: String(raw._id ?? raw.id ?? ""),
    title: String(raw.title ?? ""),
    amount: Number.isFinite(parsedAmount) ? parsedAmount : 0,
    date: String(raw.date ?? new Date().toISOString()),
    createdAt: raw.createdAt ? String(raw.createdAt) : undefined,
    category: String(raw.category ?? "Rent"),
    status,
  };
}

export async function fetchExpenses(): Promise<ExpenseRecord[]> {
  const res = await apiFetch("/expenses", { cache: "no-store" });
  if (!res.ok) {
    await throwApiError(res, `Expenses request failed with status ${res.status}`);
  }
  const data = (await res.json()) as unknown;
  const list = Array.isArray(data) ? data : [];
  return list.map((item) => mapExpense(item as Record<string, unknown>));
}

export async function createExpenseApi(
  expense: ExpenseFormInput,
): Promise<ExpenseRecord> {
  const res = await apiFetch("/expenses", {
    method: "POST",
    body: JSON.stringify(expense),
  });
  if (!res.ok) {
    await throwApiError(res, `Failed to create expense (${res.status})`);
  }
  const data = (await res.json()) as Record<string, unknown>;
  return mapExpense(data);
}

export async function updateExpenseApi(
  expense: ExpenseRecord,
): Promise<ExpenseRecord> {
  const res = await apiFetch(`/expenses/${expense.id}`, {
    method: "PUT",
    body: JSON.stringify({
      _id: expense.id,
      title: expense.title,
      amount: expense.amount,
      date: expense.date,
      category: expense.category,
      status: expense.status,
    }),
  });
  if (!res.ok) {
    await throwApiError(res, `Failed to update expense (${res.status})`);
  }
  const data = (await res.json()) as Record<string, unknown>;
  return mapExpense(data);
}

export async function deleteExpenseApi(id: string): Promise<void> {
  const res = await apiFetch(`/expenses/${id}`, { method: "DELETE" });
  if (!res.ok) {
    await throwApiError(res, `Failed to delete expense (${res.status})`);
  }
}

function mapInventoryItem(raw: Record<string, unknown>): InventoryItem {
  const parsedQty = Number(raw.quantity ?? 0);
  const parsedPurchase = Number(raw.purchasePrice ?? 0);
  const parsedSelling =
    raw.sellingPrice !== undefined &&
    raw.sellingPrice !== null &&
    raw.sellingPrice !== ""
      ? Number(raw.sellingPrice)
      : null;
  const parsedMinStock =
    raw.minimumStock !== undefined &&
    raw.minimumStock !== null &&
    raw.minimumStock !== ""
      ? Number(raw.minimumStock)
      : null;

  return {
    id: String(raw._id ?? raw.id ?? ""),
    itemName: String(raw.itemName ?? ""),
    category: String(raw.category ?? "Supplements"),
    quantity: Number.isFinite(parsedQty) ? parsedQty : 0,
    unit: String(raw.unit ?? "Piece"),
    purchasePrice: Number.isFinite(parsedPurchase) ? parsedPurchase : 0,
    sellingPrice:
      parsedSelling !== null && Number.isFinite(parsedSelling)
        ? parsedSelling
        : null,
    supplier: raw.supplier ? String(raw.supplier) : null,
    purchaseDate: raw.purchaseDate ? String(raw.purchaseDate) : null,
    expiryDate: raw.expiryDate ? String(raw.expiryDate) : null,
    minimumStock:
      parsedMinStock !== null && Number.isFinite(parsedMinStock)
        ? parsedMinStock
        : null,
  };
}

export async function fetchInventory(): Promise<InventoryItem[]> {
  const res = await apiFetch("/inventory", { cache: "no-store" });
  if (!res.ok) {
    await throwApiError(res, `Inventory request failed with status ${res.status}`);
  }
  const data = (await res.json()) as unknown;
  const list = Array.isArray(data) ? data : [];
  return list.map((item) => mapInventoryItem(item as Record<string, unknown>));
}

export async function createInventoryApi(
  item: InventoryFormInput,
): Promise<InventoryItem> {
  const res = await apiFetch("/inventory", {
    method: "POST",
    body: JSON.stringify(item),
  });
  if (!res.ok) {
    await throwApiError(res, `Failed to create inventory item (${res.status})`);
  }
  const data = (await res.json()) as Record<string, unknown>;
  return mapInventoryItem(data);
}

export async function updateInventoryApi(
  item: InventoryItem,
): Promise<InventoryItem> {
  const res = await apiFetch(`/inventory/${item.id}`, {
    method: "PUT",
    body: JSON.stringify({
      itemName: item.itemName,
      category: item.category,
      quantity: item.quantity,
      unit: item.unit,
      purchasePrice: item.purchasePrice,
      sellingPrice: item.sellingPrice,
      supplier: item.supplier,
      purchaseDate: item.purchaseDate,
      expiryDate: item.expiryDate,
      minimumStock: item.minimumStock,
    }),
  });
  if (!res.ok) {
    await throwApiError(res, `Failed to update inventory item (${res.status})`);
  }
  const data = (await res.json()) as Record<string, unknown>;
  return mapInventoryItem(data);
}

export async function deleteInventoryApi(id: string): Promise<void> {
  const res = await apiFetch(`/inventory/${id}`, { method: "DELETE" });
  if (!res.ok) {
    await throwApiError(res, `Failed to delete inventory item (${res.status})`);
  }
}

function mapEquipment(raw: Record<string, unknown>): Equipment {
  const rawStatus = String(raw.status ?? "Active");
  const status: EquipmentStatus =
    rawStatus === "Active" ||
    rawStatus === "Under Maintenance" ||
    rawStatus === "Under Repair" ||
    rawStatus === "Damaged" ||
    rawStatus === "Retired"
      ? rawStatus
      : "Active";
  const parsedPrice = Number(raw.purchasePrice ?? 0);

  return {
    id: String(raw._id ?? raw.id ?? ""),
    machineName: String(raw.machineName ?? ""),
    equipmentType: String(raw.equipmentType ?? "Cardio"),
    brand: String(raw.brand ?? ""),
    purchaseDate: String(raw.purchaseDate ?? new Date().toISOString()),
    purchasePrice: Number.isFinite(parsedPrice) ? parsedPrice : 0,
    status,
    location: String(raw.location ?? ""),
    warrantyExpiry: raw.warrantyExpiry ? String(raw.warrantyExpiry) : null,
    supplier: raw.supplier ? String(raw.supplier) : null,
    serialNumber: raw.serialNumber ? String(raw.serialNumber) : null,
    notes: raw.notes ? String(raw.notes) : null,
  };
}

export async function fetchEquipment(): Promise<Equipment[]> {
  const res = await apiFetch("/equipment", { cache: "no-store" });
  if (!res.ok) {
    await throwApiError(res, `Equipment request failed with status ${res.status}`);
  }
  const data = (await res.json()) as unknown;
  const list = Array.isArray(data) ? data : [];
  return list.map((item) => mapEquipment(item as Record<string, unknown>));
}

export async function createEquipmentApi(
  equipment: EquipmentFormInput,
): Promise<Equipment> {
  const res = await apiFetch("/equipment", {
    method: "POST",
    body: JSON.stringify(equipment),
  });
  if (!res.ok) {
    await throwApiError(res, `Failed to create equipment (${res.status})`);
  }
  const data = (await res.json()) as Record<string, unknown>;
  return mapEquipment(data);
}

export async function updateEquipmentApi(
  equipment: Equipment,
): Promise<Equipment> {
  const res = await apiFetch(`/equipment/${equipment.id}`, {
    method: "PUT",
    body: JSON.stringify({
      machineName: equipment.machineName,
      equipmentType: equipment.equipmentType,
      brand: equipment.brand,
      purchaseDate: equipment.purchaseDate,
      purchasePrice: equipment.purchasePrice,
      status: equipment.status,
      location: equipment.location,
      warrantyExpiry: equipment.warrantyExpiry,
      supplier: equipment.supplier,
      serialNumber: equipment.serialNumber,
      notes: equipment.notes,
    }),
  });
  if (!res.ok) {
    await throwApiError(res, `Failed to update equipment (${res.status})`);
  }
  const data = (await res.json()) as Record<string, unknown>;
  return mapEquipment(data);
}

export async function deleteEquipmentApi(id: string): Promise<void> {
  const res = await apiFetch(`/equipment/${id}`, { method: "DELETE" });
  if (!res.ok) {
    await throwApiError(res, `Failed to delete equipment (${res.status})`);
  }
}

function mapSupportMessage(raw: Record<string, unknown>): SupportMessage {
  return {
    id: String(raw._id ?? raw.id ?? ""),
    senderRole: String(raw.senderRole ?? "member"),
    message: String(raw.message ?? ""),
    createdAt: String(raw.createdAt ?? new Date().toISOString()),
    isRead: raw.isRead !== false,
  };
}

export async function fetchSupportMembers(): Promise<SupportChatMember[]> {
  const res = await apiFetch("/members/support/users", { cache: "no-store" });
  if (!res.ok) {
    await throwApiError(res, `Support members request failed (${res.status})`);
  }
  const data = (await res.json()) as Array<Record<string, unknown>>;
  return Array.isArray(data)
    ? data.map((m) => ({
        id: String(m._id ?? m.id ?? ""),
        name: String(m.name ?? "Unknown"),
        email: String(m.email ?? ""),
        imageUrl: m.imageUrl ? String(m.imageUrl) : null,
        status: m.status ? String(m.status) : undefined,
      }))
    : [];
}

export async function fetchMemberSupportMessages(
  memberId: string,
): Promise<SupportMessage[]> {
  const res = await apiFetch(`/members/support/${memberId}`, {
    cache: "no-store",
  });
  if (!res.ok) {
    await throwApiError(res, `Failed to fetch member messages (${res.status})`);
  }
  const data = (await res.json()) as Array<Record<string, unknown>>;
  return Array.isArray(data) ? data.map(mapSupportMessage) : [];
}

export async function markMemberSupportRead(memberId: string): Promise<void> {
  if (!memberId) return;
  await apiFetch(`/members/support/${memberId}/read`, {
    method: "PUT",
    body: JSON.stringify({}),
  });
}

export async function sendMemberSupportMessage(
  memberId: string,
  message: string,
): Promise<SupportMessage> {
  const res = await apiFetch(`/members/support/${memberId}`, {
    method: "POST",
    body: JSON.stringify({ message }),
  });
  if (!res.ok) {
    await throwApiError(res, `Failed to send message (${res.status})`);
  }
  const data = (await res.json()) as Record<string, unknown>;
  return mapSupportMessage(data);
}

export async function fetchSuperadminMessages(
  suspensionId: string,
): Promise<SupportMessage[]> {
  const res = await apiFetch(`/support/suspensions/${suspensionId}`, {
    cache: "no-store",
  });
  if (!res.ok) {
    await throwApiError(res, `Failed to fetch support messages (${res.status})`);
  }
  const data = (await res.json()) as Array<Record<string, unknown>>;
  return Array.isArray(data) ? data.map(mapSupportMessage) : [];
}

export async function markSuperadminMessagesRead(
  suspensionId: string,
): Promise<void> {
  if (!suspensionId) return;
  await apiFetch(`/support/suspensions/${suspensionId}/read`, {
    method: "PUT",
    body: JSON.stringify({}),
  });
}

export async function sendSuperadminMessage(
  suspensionId: string,
  message: string,
): Promise<SupportMessage> {
  const res = await apiFetch(`/support/suspensions/${suspensionId}`, {
    method: "POST",
    body: JSON.stringify({ message }),
  });
  if (!res.ok) {
    await throwApiError(res, `Failed to send support message (${res.status})`);
  }
  const data = (await res.json()) as Record<string, unknown>;
  return mapSupportMessage(data);
}

function mapBroadcast(raw: Record<string, unknown>): BroadcastItem {
  return {
    id: String(raw._id ?? raw.id ?? ""),
    subject: String(raw.subject ?? ""),
    message: String(raw.message ?? ""),
    createdAt: String(raw.createdAt ?? new Date().toISOString()),
  };
}

export async function fetchBroadcasts(): Promise<BroadcastItem[]> {
  const res = await apiFetch("/notifications/broadcast", { cache: "no-store" });
  if (!res.ok) {
    await throwApiError(res, `Broadcasts request failed (${res.status})`);
  }
  const data = (await res.json()) as Array<Record<string, unknown>>;
  return Array.isArray(data) ? data.map(mapBroadcast) : [];
}

export async function fetchBroadcastDetails(
  id: string,
): Promise<BroadcastDetails> {
  const res = await apiFetch(`/notifications/broadcast/${id}`, {
    cache: "no-store",
  });
  if (!res.ok) {
    await throwApiError(res, `Broadcast details failed (${res.status})`);
  }
  const data = (await res.json()) as {
    broadcast?: Record<string, unknown>;
    receipts?: Array<Record<string, unknown>>;
  };

  const broadcast = mapBroadcast(data.broadcast ?? {});
  const receipts: BroadcastReceipt[] = Array.isArray(data.receipts)
    ? data.receipts.map((r) => {
        const memObj =
          (r.member as Record<string, unknown> | null | undefined) ?? {};
        return {
          member: {
            id: String(memObj._id ?? memObj.id ?? ""),
            name: String(memObj.name ?? "Unknown Member"),
            imageUrl: memObj.imageUrl ? String(memObj.imageUrl) : null,
          },
          isRead: Boolean(r.isRead),
          readAt: r.readAt ? String(r.readAt) : null,
        };
      })
    : [];

  return { broadcast, receipts };
}

export async function sendBroadcastApi(
  input: SendBroadcastInput,
): Promise<BroadcastItem> {
  const res = await apiFetch("/notifications/broadcast", {
    method: "POST",
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    await throwApiError(res, `Failed to send broadcast (${res.status})`);
  }
  const data = (await res.json()) as {
    broadcast?: Record<string, unknown>;
  };
  return mapBroadcast(data.broadcast ?? {});
}

export async function updateUserSettingsApi(
  settings: Record<string, unknown>,
): Promise<Record<string, unknown>> {
  const res = await apiFetch("/auth/settings", {
    method: "PUT",
    body: JSON.stringify({ settings }),
  });
  if (!res.ok) {
    await throwApiError(res, `Failed to update settings (${res.status})`);
  }
  return (await res.json()) as Record<string, unknown>;
}

export async function updatePasswordApi(
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  const res = await apiFetch("/auth/password", {
    method: "PUT",
    body: JSON.stringify({ currentPassword, newPassword }),
  });
  if (!res.ok) {
    await throwApiError(res, `Failed to update password (${res.status})`);
  }
}

export async function setup2FAApi(
  method: "app" | "email" = "app",
): Promise<{ qrCodeUrl?: string; secret?: string }> {
  const res = await apiFetch("/auth/2fa/setup", {
    method: "POST",
    body: JSON.stringify({ method }),
  });
  if (!res.ok) {
    await throwApiError(res, `Failed to initialize 2FA (${res.status})`);
  }
  return (await res.json()) as { qrCodeUrl?: string; secret?: string };
}

export async function verify2FASetupApi(code: string): Promise<void> {
  const res = await apiFetch("/auth/2fa/verify-setup", {
    method: "POST",
    body: JSON.stringify({ code }),
  });
  if (!res.ok) {
    await throwApiError(res, `Invalid verification code (${res.status})`);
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
  if (!res.ok) {
    await throwApiError(res, `Failed to disable 2FA (${res.status})`);
  }
}

export async function fetchVapidPublicKeyApi(): Promise<string> {
  const res = await apiFetch("/notifications/vapid-public-key", {
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error("Could not fetch VAPID public key");
  }
  const data = (await res.json()) as { publicKey?: string };
  if (!data.publicKey) {
    throw new Error("VAPID public key is not configured on the server");
  }
  return data.publicKey;
}

export async function subscribePushApi(
  subscription: PushSubscriptionJSON,
): Promise<void> {
  const res = await apiFetch("/notifications/subscribe", {
    method: "POST",
    body: JSON.stringify({ subscription }),
  });
  if (!res.ok) {
    await throwApiError(res, `Push subscribe failed (${res.status})`);
  }
}

export async function unsubscribePushApi(endpoint: string): Promise<void> {
  const res = await apiFetch("/notifications/unsubscribe", {
    method: "POST",
    body: JSON.stringify({ endpoint }),
  });
  if (!res.ok) {
    await throwApiError(res, `Push unsubscribe failed (${res.status})`);
  }
}

export class AuthSessionError extends Error {
  status: number;
  isSuspended: boolean;
  suspensionId?: string;

  constructor(
    message: string,
    options: { status: number; isSuspended?: boolean; suspensionId?: string },
  ) {
    super(message);
    this.status = options.status;
    this.isSuspended = Boolean(options.isSuspended);
    this.suspensionId = options.suspensionId;
  }
}

export async function fetchCurrentUserStrict(): Promise<UserData> {
  const res = await apiFetch("/auth/me", { cache: "no-store" });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as {
      message?: string;
      isSuspended?: boolean;
      suspensionId?: string;
    };
    throw new AuthSessionError(
      body.message ?? `Profile request failed (${res.status})`,
      {
        status: res.status,
        isSuspended: body.isSuspended,
        suspensionId: body.suspensionId,
      },
    );
  }
  return (await res.json()) as UserData;
}

export async function updateProfileApi(payload: {
  name?: string;
  phone?: string;
  gymName?: string;
  address?: string;
  contactPhone?: string;
}): Promise<UserData> {
  const res = await apiFetch("/auth/profile", {
    method: "PUT",
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    await throwApiError(res, `Failed to update profile (${res.status})`);
  }
  return (await res.json()) as UserData;
}

export async function uploadProfileImageApi(file: File): Promise<string> {
  const form = new FormData();
  form.append("profileImage", file);

  const res = await apiFetch("/auth/profile-image", {
    method: "PUT",
    body: form,
  });
  if (!res.ok) {
    await throwApiError(res, `Failed to upload avatar (${res.status})`);
  }
  const data = (await res.json()) as { profileImage?: string };
  return data.profileImage ?? "";
}

export async function deleteProfileImageApi(): Promise<void> {
  const res = await apiFetch("/auth/profile-image", { method: "DELETE" });
  if (!res.ok) {
    await throwApiError(res, `Failed to remove avatar (${res.status})`);
  }
}

export async function uploadGymLogoApi(file: File): Promise<string> {
  const form = new FormData();
  form.append("logo", file);

  const res = await apiFetch("/auth/gym-logo", {
    method: "PUT",
    body: form,
  });
  if (!res.ok) {
    await throwApiError(res, `Failed to upload gym logo (${res.status})`);
  }
  const data = (await res.json()) as { logo?: string };
  return data.logo ?? "";
}

export interface LoginResponse {
  authenticated?: boolean;
  token?: string;
  userId?: string;
  method?: string;
  requires2FA?: boolean;
  requiresEmailVerification?: boolean;
  isSuspended?: boolean;
  suspensionId?: string;
  isNewUser?: boolean;
  message?: string;
}

export async function loginApi(
  email: string,
  password: string,
): Promise<LoginResponse> {
  const res = await apiFetch("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });

  const data = (await res.json().catch(() => ({}))) as LoginResponse;

  if (!res.ok) {
    if (res.status === 403 && data.isSuspended) {
      return {
        isSuspended: true,
        suspensionId: data.suspensionId,
        message: data.message || "Your account is currently suspended.",
      };
    }
    throw new Error(data.message || `Sign in failed (${res.status})`);
  }

  return data;
}

export async function verify2FALoginApi(
  userId: string,
  code: string,
): Promise<LoginResponse> {
  const res = await apiFetch("/auth/verify-2fa", {
    method: "POST",
    body: JSON.stringify({ userId, code }),
  });

  const data = (await res.json().catch(() => ({}))) as LoginResponse;
  if (!res.ok) {
    if (res.status === 403 && data.isSuspended) {
      return {
        isSuspended: true,
        suspensionId: data.suspensionId,
        message: data.message || "Your account is currently suspended.",
      };
    }
    throw new Error(data.message || `Invalid 2FA code (${res.status})`);
  }

  return data;
}

export async function sendFallback2FAApi(userId: string): Promise<string> {
  const res = await apiFetch("/auth/send-fallback-2fa", {
    method: "POST",
    body: JSON.stringify({ userId }),
  });
  const data = (await res.json().catch(() => ({}))) as { message?: string };
  if (!res.ok) {
    throw new Error(data.message || "Failed to send backup OTP");
  }
  return data.message || "Backup OTP sent to your email";
}

export async function forgotPasswordApi(email: string): Promise<string> {
  const res = await apiFetch("/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
  const data = (await res.json().catch(() => ({}))) as { message?: string };
  if (!res.ok) {
    throw new Error(data.message || "Failed to send reset code");
  }
  return data.message || "Password reset code sent to your email.";
}

export async function resetPasswordApi(
  email: string,
  code: string,
  newPassword: string,
): Promise<string> {
  const res = await apiFetch("/auth/reset-password", {
    method: "POST",
    body: JSON.stringify({ email, code, newPassword }),
  });
  const data = (await res.json().catch(() => ({}))) as { message?: string };
  if (!res.ok) {
    throw new Error(data.message || "Failed to reset password");
  }
  return data.message || "Password reset successfully! You can now log in.";
}

export interface VerifyEmailResponse {
  authenticated?: boolean;
  _id?: string;
  name?: string;
  email?: string;
  profileImage?: string;
  role?: string;
  token?: string;
  message?: string;
}

export async function verifyEmailApi(
  userId: string,
  code: string,
): Promise<VerifyEmailResponse> {
  const res = await apiFetch("/auth/verify-email", {
    method: "POST",
    body: JSON.stringify({ userId, code }),
  });
  const data = (await res.json().catch(() => ({}))) as VerifyEmailResponse;
  if (!res.ok) {
    throw new Error(data.message || `Verification failed (${res.status})`);
  }
  return data;
}

export async function logoutApi(): Promise<void> {
  await apiFetch("/auth/logout", { method: "POST" }).catch(() => {});
}

export async function fetchPublicSuspensionMessages(
  suspensionId: string,
): Promise<SupportMessage[]> {
  const res = await apiFetch(
    `/support/suspensions/public/${encodeURIComponent(suspensionId)}`,
    { cache: "no-store" },
  );
  if (!res.ok) {
    throw new Error(`Failed to load messages (${res.status})`);
  }
  const data = (await res.json().catch(() => [])) as Array<
    Record<string, unknown>
  >;
  return Array.isArray(data) ? data.map(mapSupportMessage) : [];
}

export async function sendPublicSuspensionMessage(
  suspensionId: string,
  message: string,
): Promise<SupportMessage> {
  const res = await apiFetch(
    `/support/suspensions/public/${encodeURIComponent(suspensionId)}`,
    {
      method: "POST",
      body: JSON.stringify({ message }),
    },
  );
  const data = (await res.json().catch(() => ({}))) as Record<
    string,
    unknown
  >;
  if (!res.ok) {
    throw new Error(
      typeof data.message === "string"
        ? data.message
        : `Failed to send message (${res.status})`,
    );
  }
  return mapSupportMessage(data);
}

export interface SignupResponse {
  authenticated?: boolean;
  requiresEmailVerification?: boolean;
  userId?: string;
  token?: string;
  message?: string;
}

export async function signupApi(params: {
  name: string;
  email: string;
  password: string;
  profileImage?: File | null;
}): Promise<SignupResponse> {
  const form = new FormData();
  form.append("name", params.name);
  form.append("email", params.email);
  form.append("password", params.password);
  if (params.profileImage) {
    form.append("profileImage", params.profileImage);
  }

  const res = await apiFetch("/auth/signup", {
    method: "POST",
    body: form,
  });

  const data = (await res.json().catch(() => ({}))) as SignupResponse;
  if (!res.ok) {
    throw new Error(data.message || `Signup failed (${res.status})`);
  }
  return data;
}

export async function setupGymApi(params: {
  name: string;
  address: string;
  contactPhone: string;
  logo?: File | null;
}): Promise<Record<string, unknown>> {
  const form = new FormData();
  form.append("name", params.name);
  form.append("address", params.address);
  form.append("contactPhone", params.contactPhone);
  if (params.logo) {
    form.append("logo", params.logo);
  }

  const res = await apiFetch("/gyms/setup", {
    method: "POST",
    body: form,
  });

  if (!res.ok) {
    await throwApiError(res, `Failed to setup gym (${res.status})`);
  }

  return (await res.json().catch(() => ({}))) as Record<string, unknown>;
}

export async function subscribePlanApi(params: {
  plan: string;
  isTrialActive?: boolean;
  billingCycle?: string;
  paymentMethod?: string;
}): Promise<Record<string, unknown>> {
  const res = await apiFetch("/gyms/subscribe", {
    method: "POST",
    body: JSON.stringify(params),
  });

  if (!res.ok) {
    await throwApiError(res, `Failed to activate plan (${res.status})`);
  }

  return (await res.json().catch(() => ({}))) as Record<string, unknown>;
}

export async function googleLoginApi(payload: {
  name: string;
  email: string;
  profileImage?: string;
  googleId: string;
}): Promise<LoginResponse> {
  const res = await apiFetch("/auth/google-login", {
    method: "POST",
    body: JSON.stringify(payload),
  });

  const data = (await res.json().catch(() => ({}))) as LoginResponse;
  if (!res.ok) {
    if (res.status === 403 && data.isSuspended) {
      return {
        isSuspended: true,
        suspensionId: data.suspensionId,
        message: data.message || "Your account is currently suspended.",
      };
    }
    throw new Error(
      data.message || `Google authentication failed (${res.status})`,
    );
  }
  return data;
}

export interface ActiveSessionItem {
  id: string;
  userAgent: string;
  ipAddress: string;
  lastActive: string | null;
}

export async function fetchActiveSessionsApi(): Promise<ActiveSessionItem[]> {
  const res = await apiFetch("/auth/sessions", { cache: "no-store" });
  if (!res.ok) {
    await throwApiError(res, `Failed to fetch sessions (${res.status})`);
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
  if (!res.ok) {
    await throwApiError(res, `Failed to revoke session (${res.status})`);
  }
}
