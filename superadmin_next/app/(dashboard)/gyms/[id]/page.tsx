"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  Activity,
  ArrowLeft,
  Ban,
  CheckCircle2,
  CreditCard,
  DollarSign,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  TrendingUp,
  User,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import {
  fetchGymDetails,
  reactivateGymOwnerApi,
  suspendGymOwnerApi,
} from "@/lib/api";
import { PREVIEW_GYMS_LIST } from "@/lib/preview-data";
import { HighlightedText } from "@/components/gyms/highlighted-text";
import type {
  GymMemberSummary,
  GymStaffSummary,
  SuperadminGymDetails,
} from "@/types/superadmin";

type TabKey = "staff" | "trainers" | "members";

function getStatusBadgeClass(status: string): string {
  if (status === "Active") {
    return "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400";
  }
  if (status === "Pending") {
    return "bg-orange-500/10 text-orange-500";
  }
  if (status === "Trial") {
    return "bg-blue-500/10 text-blue-500";
  }
  return "bg-red-500/10 text-red-500";
}

function getPersonStatusClass(status: string): string {
  return status.toLowerCase() === "active"
    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
    : "bg-red-500/10 text-red-500";
}

function formatJoinedDate(raw: string): string {
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return "Joined: Unknown";
  return `Joined: ${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()}`;
}

function buildPreviewDetails(gymId: string): SuperadminGymDetails | null {
  const match = PREVIEW_GYMS_LIST.find((g) => g.id === gymId);
  if (!match) return null;
  return {
    id: match.id,
    gymName: match.gymName,
    location: match.location,
    ownerName: match.ownerName,
    email: match.email,
    phone: match.phone,
    imageUrl: null,
    userStatus: match.status === "Suspended" ? "suspended" : "active",
    plan: match.plan,
    status: match.status,
    registeredAt: match.registeredAt,
    stats: {
      totalMembers: match.activeMembers,
      monthlyRevenue: match.revenue,
      growth: "+12%",
    },
    staff: [],
    trainers: [],
    members: [],
    recentActivity: [
      {
        id: "preview-created",
        title: "Account created",
        date: formatJoinedDate(match.registeredAt).replace("Joined: ", ""),
        icon: "userPlus",
      },
    ],
  };
}

function ActivityIcon({ icon }: { icon: string }) {
  if (icon === "userPlus") return <UserPlus className="h-4 w-4" />;
  if (icon === "creditCard") return <CreditCard className="h-4 w-4" />;
  if (icon === "users") return <Users className="h-4 w-4" />;
  return <Activity className="h-4 w-4" />;
}

function GymDetailsContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const gymId = decodeURIComponent(params.id ?? "");

  const [gym, setGym] = useState<SuperadminGymDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [isPreview, setIsPreview] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<TabKey>("staff");
  const [tabSearch, setTabSearch] = useState("");

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3500);
  }, []);

  const loadGym = useCallback(async () => {
    if (!gymId) {
      setLoading(false);
      return;
    }
    try {
      const details = await fetchGymDetails(gymId);
      setGym(details);
      setIsPreview(false);
      setErrorMessage(null);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to load gym details";
      const preview = buildPreviewDetails(gymId);
      if (preview && msg === "NO_TOKEN") {
        setGym(preview);
        setIsPreview(true);
        setErrorMessage(null);
      } else {
        setGym(null);
        setIsPreview(false);
        setErrorMessage(msg === "NO_TOKEN" ? "Please sign in as Superadmin." : msg);
      }
    } finally {
      setLoading(false);
    }
  }, [gymId]);

  useEffect(() => {
    let active = true;
    const init = async () => {
      await Promise.resolve();
      if (active) {
        await loadGym();
      }
    };
    void init();
    return () => {
      active = false;
    };
  }, [loadGym]);

  const isSuspended =
    gym?.userStatus === "suspended" || gym?.status === "Suspended";

  const handleToggleSuspension = async () => {
    if (!gym || actionBusy) return;
    setActionBusy(true);

    if (isPreview) {
      const nextUserStatus = isSuspended ? "active" : "suspended";
      setGym({
        ...gym,
        userStatus: nextUserStatus,
        status: isSuspended ? "Active" : "Suspended",
      });
      showToast(
        `${gym.gymName} ${isSuspended ? "reactivated" : "suspended"} in UI Preview Mode.`,
      );
      setActionBusy(false);
      return;
    }

    try {
      if (isSuspended) {
        await reactivateGymOwnerApi(gym.id);
        showToast(`${gym.gymName} reactivated successfully.`);
      } else {
        await suspendGymOwnerApi(gym.id);
        showToast(`${gym.gymName} suspended successfully.`);
      }
      await loadGym();
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : "Failed to update account status.",
      );
    } finally {
      setActionBusy(false);
    }
  };

  const tabs = useMemo(
    () => [
      {
        key: "staff" as const,
        title: "Staff Members",
        count: gym?.staff.length ?? 0,
      },
      {
        key: "trainers" as const,
        title: "Trainers",
        count: gym?.trainers.length ?? 0,
      },
      {
        key: "members" as const,
        title: "Gym Members",
        count: gym?.members.length ?? 0,
      },
    ],
    [gym],
  );

  const filteredStaff = useMemo(() => {
    const list =
      activeTab === "staff" ? (gym?.staff ?? []) : (gym?.trainers ?? []);
    const q = tabSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter((item) =>
      item.name
        .toLowerCase()
        .split(/\s+/)
        .some((w) => w.startsWith(q)) || item.name.toLowerCase().includes(q),
    );
  }, [activeTab, gym, tabSearch]);

  const filteredMembers = useMemo(() => {
    const list = gym?.members ?? [];
    const q = tabSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter((item) =>
      item.name
        .toLowerCase()
        .split(/\s+/)
        .some((w) => w.startsWith(q)) || item.name.toLowerCase().includes(q),
    );
  }, [gym, tabSearch]);

  if (loading) {
    return (
      <div className="flex h-full min-h-[400px] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-300 border-t-[#F59E0B] dark:border-gray-700" />
      </div>
    );
  }

  if (!gym) {
    return (
      <div className="space-y-4">
        <Link
          href="/gyms"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--foreground)] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Gym Owners</span>
        </Link>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center">
          <p className="text-base font-bold text-[var(--foreground)]">
            {errorMessage || "Gym owner profile not found"}
          </p>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              void loadGym();
            }}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#F59E0B] px-4 py-2 text-xs font-bold text-black hover:opacity-90"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Retry</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/gyms"
            aria-label="Back to Gym Owners"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] transition-colors hover:bg-black/5 dark:hover:bg-white/5"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h2 className="text-2xl font-bold text-[var(--foreground)]">
              Gym Owner Details
            </h2>
            <p className="text-xs text-[var(--muted)]">
              Inspect gym profile, team, members, and account status.
            </p>
          </div>
        </div>
      </div>

      {/* Main Profile Card */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[0_4px_12px_rgba(0,0,0,0.03)]">
        <div className="flex flex-col items-center gap-6 md:flex-row md:items-start">
          {/* Avatar */}
          <button
            type="button"
            onClick={() => {
              if (gym.imageUrl) setLightboxOpen(true);
            }}
            className={`relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full border-[3px] border-[#F59E0B] bg-[#F59E0B]/10 text-[#F59E0B] ${
              gym.imageUrl ? "cursor-pointer" : "cursor-default"
            }`}
          >
            {gym.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={gym.imageUrl}
                alt={gym.ownerName}
                className="h-full w-full object-cover"
              />
            ) : (
              <User className="h-11 w-11" />
            )}
          </button>

          {/* Info */}
          <div className="min-w-0 flex-1 text-center md:text-left">
            <h3 className="text-2xl font-bold text-[var(--foreground)]">
              {gym.gymName}
            </h3>
            <p className="mt-1 text-sm font-medium text-[var(--foreground)]/85">
              Owner: {gym.ownerName}
            </p>

            <div className="mt-3 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-[var(--muted)] md:justify-start">
              <span className="inline-flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5" />
                <span>{gym.email}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5" />
                <span>{gym.phone}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5" />
                <span>{gym.location}</span>
              </span>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-3 md:justify-start">
              <span
                className={`rounded-xl px-3 py-1 text-xs font-bold ${getStatusBadgeClass(gym.status)}`}
              >
                {gym.status}
              </span>
              <span className="text-xs text-[var(--muted)]">
                {formatJoinedDate(gym.registeredAt)}
              </span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex shrink-0 flex-col gap-2">
            {isSuspended ? (
              <button
                type="button"
                disabled={actionBusy}
                onClick={() => void handleToggleSuspension()}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>
                  {actionBusy ? "Updating..." : "Reactivate Account"}
                </span>
              </button>
            ) : (
              <button
                type="button"
                disabled={actionBusy}
                onClick={() => void handleToggleSuspension()}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-500 px-4 py-2.5 text-xs font-bold text-red-500 transition-colors hover:bg-red-500/10 disabled:opacity-60"
              >
                <Ban className="h-4 w-4" />
                <span>{actionBusy ? "Updating..." : "Suspend Account"}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Stats + Recent Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Stats */}
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[0_4px_12px_rgba(0,0,0,0.03)]">
          <h3 className="text-base font-bold text-[var(--foreground)]">
            Gym Statistics
          </h3>
          <div className="mt-5 divide-y divide-[var(--border)]">
            <div className="flex items-center justify-between py-3.5">
              <span className="inline-flex items-center gap-2.5 text-sm text-[var(--muted)]">
                <Users className="h-4 w-4 text-[#F59E0B]" />
                <span>Total Members</span>
              </span>
              <span className="text-base font-bold text-[var(--foreground)]">
                {gym.stats.totalMembers}
              </span>
            </div>
            <div className="flex items-center justify-between py-3.5">
              <span className="inline-flex items-center gap-2.5 text-sm text-[var(--muted)]">
                <DollarSign className="h-4 w-4 text-[#F59E0B]" />
                <span>Total Revenue</span>
              </span>
              <span className="font-mono text-base font-bold text-[var(--foreground)]">
                {gym.stats.monthlyRevenue}
              </span>
            </div>
            <div className="flex items-center justify-between py-3.5">
              <span className="inline-flex items-center gap-2.5 text-sm text-[var(--muted)]">
                <CreditCard className="h-4 w-4 text-[#F59E0B]" />
                <span>Current Plan</span>
              </span>
              <span className="text-sm font-bold text-[var(--foreground)]">
                {gym.plan}
              </span>
            </div>
            <div className="flex items-center justify-between pt-3.5">
              <span className="inline-flex items-center gap-2.5 text-sm text-[var(--muted)]">
                <TrendingUp className="h-4 w-4 text-[#F59E0B]" />
                <span>Growth (MoM)</span>
              </span>
              <span className="text-sm font-bold text-emerald-500">
                {gym.stats.growth}
              </span>
            </div>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[0_4px_12px_rgba(0,0,0,0.03)] lg:col-span-2">
          <h3 className="text-base font-bold text-[var(--foreground)]">
            Recent Activity
          </h3>
          {gym.recentActivity.length === 0 ? (
            <p className="mt-6 text-sm text-[var(--muted)]">
              No recent activity
            </p>
          ) : (
            <div className="mt-5 space-y-4">
              {gym.recentActivity.map((item, idx) => (
                <div key={`${item.id}-${idx}`} className="flex items-start gap-3.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F59E0B]/10 text-[#F59E0B]">
                    <ActivityIcon icon={item.icon} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[var(--foreground)]">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--muted)]">
                      {item.date}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Tabbed Lists Section */}
      <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-[0_4px_12px_rgba(0,0,0,0.03)]">
        {/* Tabs */}
        <div className="flex overflow-x-auto border-b border-[var(--border)]">
          {tabs.map((tab) => {
            const selected = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setActiveTab(tab.key);
                  setTabSearch("");
                }}
                className={`flex shrink-0 items-center gap-2 border-b-[3px] px-6 py-4 text-sm transition-colors ${
                  selected
                    ? "border-[#F59E0B] font-bold text-[#F59E0B]"
                    : "border-transparent text-[var(--muted)] hover:text-[var(--foreground)]"
                }`}
              >
                <span>{tab.title}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                    selected
                      ? "bg-[#F59E0B]/15 text-[#F59E0B]"
                      : "bg-[var(--background)] text-[var(--muted)]"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search */}
        <div className="border-b border-[var(--border)] p-5">
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
            <input
              type="text"
              value={tabSearch}
              onChange={(e) => setTabSearch(e.target.value)}
              placeholder={`Search ${
                activeTab === "staff"
                  ? "staff members"
                  : activeTab === "trainers"
                    ? "trainers"
                    : "gym members"
              } by name...`}
              className="h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--background)] pr-4 pl-10 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:border-[#F59E0B] focus:outline-none"
            />
          </div>
        </div>

        {/* List Table */}
        {activeTab === "members" ? (
          <>
            <div className="grid grid-cols-12 border-b border-[var(--border)] bg-[var(--background)] px-6 py-3 text-[11px] font-bold tracking-wider text-[var(--muted)] uppercase">
              <div className="col-span-5">Name</div>
              <div className="col-span-3">Plan Type</div>
              <div className="col-span-2">Join Date</div>
              <div className="col-span-2 text-right">Status</div>
            </div>
            {filteredMembers.length === 0 ? (
              <div className="p-10 text-center text-sm text-[var(--muted)]">
                No matching results found
              </div>
            ) : (
              <div className="divide-y divide-[var(--border)]">
                {filteredMembers.map((member: GymMemberSummary) => (
                  <button
                    key={member.id}
                    type="button"
                    onClick={() =>
                      router.push(
                        `/gyms/${encodeURIComponent(gym.id)}/person/${encodeURIComponent(member.id)}?role=Member&name=${encodeURIComponent(member.name)}`,
                      )
                    }
                    className="grid w-full grid-cols-12 items-center px-6 py-3.5 text-left transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.02]"
                  >
                    <div className="col-span-5 flex min-w-0 items-center gap-3 pr-2">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#F59E0B]/10 text-[#F59E0B]">
                        {member.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={member.imageUrl}
                            alt={member.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <User className="h-3.5 w-3.5" />
                        )}
                      </span>
                      <HighlightedText
                        text={member.name}
                        query={tabSearch}
                        className="truncate text-[13px] font-bold text-[var(--foreground)]"
                      />
                    </div>
                    <div className="col-span-3 truncate pr-2 text-[13px] text-[var(--foreground)]">
                      {member.plan}
                    </div>
                    <div className="col-span-2 truncate pr-2 text-xs text-[var(--muted)]">
                      {member.date}
                    </div>
                    <div className="col-span-2 flex justify-end">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${getPersonStatusClass(member.status)}`}
                      >
                        {member.status}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </>
        ) : (
          <>
            <div className="grid grid-cols-12 border-b border-[var(--border)] bg-[var(--background)] px-6 py-3 text-[11px] font-bold tracking-wider text-[var(--muted)] uppercase">
              <div className="col-span-4">Name</div>
              <div className="col-span-3">
                {activeTab === "trainers" ? "Specialty" : "Role"}
              </div>
              <div className="col-span-3">Email</div>
              <div className="col-span-2 text-right">Status</div>
            </div>
            {filteredStaff.length === 0 ? (
              <div className="p-10 text-center text-sm text-[var(--muted)]">
                No matching results found
              </div>
            ) : (
              <div className="divide-y divide-[var(--border)]">
                {filteredStaff.map((person: GymStaffSummary) => {
                  const roleParam =
                    activeTab === "trainers" ? "Trainer" : "Staff";
                  return (
                    <button
                      key={person.id}
                      type="button"
                      onClick={() =>
                        router.push(
                          `/gyms/${encodeURIComponent(gym.id)}/person/${encodeURIComponent(person.id)}?role=${encodeURIComponent(roleParam)}&name=${encodeURIComponent(person.name)}`,
                        )
                      }
                      className="grid w-full grid-cols-12 items-center px-6 py-3.5 text-left transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.02]"
                    >
                      <div className="col-span-4 flex min-w-0 items-center gap-3 pr-2">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#F59E0B]/10 text-[#F59E0B]">
                          {person.imageUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={person.imageUrl}
                              alt={person.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <User className="h-3.5 w-3.5" />
                          )}
                        </span>
                        <HighlightedText
                          text={person.name}
                          query={tabSearch}
                          className="truncate text-[13px] font-bold text-[var(--foreground)]"
                        />
                      </div>
                      <div className="col-span-3 truncate pr-2 text-[13px] text-[var(--foreground)]">
                        {person.role}
                      </div>
                      <div className="col-span-3 truncate pr-2 text-xs text-[var(--muted)]">
                        {person.email}
                      </div>
                      <div className="col-span-2 flex justify-end">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${getPersonStatusClass(person.status)}`}
                        >
                          {person.status}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>

      {/* Avatar Lightbox Modal */}
      {lightboxOpen && gym.imageUrl && (
        <div
          onClick={() => setLightboxOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[85vh] max-w-2xl overflow-hidden rounded-2xl bg-[#111]"
          >
            <button
              type="button"
              aria-label="Close image preview"
              onClick={() => setLightboxOpen(false)}
              className="absolute top-3 right-3 z-10 rounded-full bg-black/60 p-2 text-white hover:bg-black"
            >
              <X className="h-5 w-5" />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={gym.imageUrl}
              alt={gym.ownerName}
              className="max-h-[85vh] w-auto object-contain"
            />
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed right-6 bottom-6 z-50 rounded-xl bg-[#161616] px-4 py-3 text-xs font-semibold text-white shadow-xl dark:bg-[#F59E0B] dark:text-black">
          {toast}
        </div>
      )}
    </div>
  );
}

export default function GymDetailsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-full min-h-[400px] items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-300 border-t-[#F59E0B] dark:border-gray-700" />
        </div>
      }
    >
      <GymDetailsContent />
    </Suspense>
  );
}
