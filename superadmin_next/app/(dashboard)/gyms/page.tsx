"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Ban,
  CheckCircle2,
  ChevronRight,
  Eye,
  MapPin,
  MoreHorizontal,
  Plus,
  RefreshCw,
  Search,
  User,
} from "lucide-react";
import {
  fetchAllGyms,
  reactivateGymOwnerApi,
  suspendGymOwnerApi,
} from "@/lib/api";
import { PREVIEW_GYMS_LIST } from "@/lib/preview-data";
import { AddGymModal } from "@/components/gyms/add-gym-modal";
import { HighlightedText } from "@/components/gyms/highlighted-text";
import {
  StickyHeaderBar,
  StickyScrollPage,
  StickyTableHeader,
} from "@/components/layout/sticky-page-header";
import type { SuperadminGymRow } from "@/types/superadmin";

const STATUS_OPTIONS = ["All", "Active", "Pending", "Suspended", "Trial"];
const PLAN_OPTIONS = ["All", "Basic", "Pro", "Enterprise"];

function getPlanColors(plan: string): string {
  const normalized = plan.replace(/ Plan$/i, "").toLowerCase();
  if (normalized === "pro") return "bg-[#D3E2FF] text-[#0055FF]";
  if (normalized === "enterprise") return "bg-[#E0E7FF] text-[#4338CA]";
  if (normalized === "basic") return "bg-[#F3E8FF] text-[#7E22CE]";
  if (normalized.includes("trial")) return "bg-[#E0F2FE] text-[#0369A1]";
  return "bg-[#FEF3C7] text-[#B45309]";
}

function getStatusColors(status: string) {
  if (status === "Active") {
    return {
      pill: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
      dot: "bg-emerald-500",
    };
  }
  if (status === "Pending") {
    return {
      pill: "bg-orange-500/10 text-orange-500",
      dot: "bg-orange-500",
    };
  }
  if (status === "Trial") {
    return {
      pill: "bg-blue-500/10 text-blue-500",
      dot: "bg-blue-500",
    };
  }
  return {
    pill: "bg-red-500/10 text-red-500",
    dot: "bg-red-500",
  };
}

function GymOwnersContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialPlanParam = searchParams.get("plan");
  const initialStatusParam = searchParams.get("status");
  const fromSubscriptions = searchParams.get("from") === "subscriptions";

  const [gyms, setGyms] = useState<SuperadminGymRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [isPreview, setIsPreview] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatus, setSelectedStatus] = useState(
    initialStatusParam || "All",
  );
  const [selectedPlan, setSelectedPlan] = useState(initialPlanParam || "All");

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [openActionId, setOpenActionId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3500);
  }, []);

  const loadGyms = useCallback(async () => {
    try {
      const list = await fetchAllGyms();
      setGyms(list);
      setIsPreview(false);
      setErrorMessage(null);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to load gyms";
      setErrorMessage(msg === "NO_TOKEN" ? null : msg);
      setGyms(PREVIEW_GYMS_LIST);
      setIsPreview(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const init = async () => {
      await Promise.resolve();
      if (active) {
        await loadGyms();
      }
    };
    void init();
    return () => {
      active = false;
    };
  }, [loadGyms]);

  useEffect(() => {
    if (!openActionId) return;
    const handleOutsideClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target?.closest("[data-gym-actions-menu]")) {
        setOpenActionId(null);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [openActionId]);

  const filteredGyms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return gyms.filter((gym) => {
      if (
        selectedStatus !== "All" &&
        gym.status.toLowerCase() !== selectedStatus.toLowerCase()
      ) {
        return false;
      }
      if (selectedPlan !== "All") {
        const normalizedPlan = gym.plan.replace(/ Plan$/i, "").toLowerCase();
        if (normalizedPlan !== selectedPlan.toLowerCase()) {
          return false;
        }
      }
      if (!q) return true;

      const gymWords = gym.gymName.toLowerCase().split(/\s+/);
      const ownerWords = gym.ownerName.toLowerCase().split(/\s+/);
      return (
        gymWords.some((w) => w.startsWith(q)) ||
        ownerWords.some((w) => w.startsWith(q)) ||
        gym.gymName.toLowerCase().includes(q) ||
        gym.ownerName.toLowerCase().includes(q)
      );
    });
  }, [gyms, searchQuery, selectedStatus, selectedPlan]);

  const handleToggleSuspension = async (gym: SuperadminGymRow) => {
    setOpenActionId(null);
    const willReactivate =
      gym.status === "Suspended" || gym.userStatus === "suspended";
    const nextStatus = willReactivate ? "Active" : "Suspended";

    if (isPreview) {
      setGyms((prev) =>
        prev.map((item) =>
          item.id === gym.id
            ? {
                ...item,
                status: nextStatus,
                userStatus: willReactivate ? "active" : "suspended",
              }
            : item,
        ),
      );
      showToast(
        `${gym.gymName} marked ${nextStatus} in UI Preview Mode.`,
      );
      return;
    }

    try {
      if (willReactivate) {
        await reactivateGymOwnerApi(gym.id);
      } else {
        await suspendGymOwnerApi(gym.id);
      }
      await loadGyms();
      showToast(
        willReactivate
          ? `${gym.gymName} reactivated.`
          : `${gym.gymName} suspended.`,
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to update gym status.",
      );
    }
  };

  if (loading) {
    return (
      <div className="flex h-full min-h-[400px] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-300 border-t-[#F59E0B] dark:border-gray-700" />
      </div>
    );
  }

  return (
    <StickyScrollPage className="shrink-0 space-y-4 pb-6">
      {/* Preview Mode Banner */}
      {isPreview && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-300">
          <span>
            {errorMessage
              ? `Live API unavailable (${errorMessage}) — showing UI Preview Mode.`
              : "UI Preview Mode — sign in via /login or set a Superadmin JWT in localStorage ('token') to view live gyms."}
          </span>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              void loadGyms();
            }}
            className="inline-flex items-center gap-1 rounded-md bg-amber-500/20 px-2.5 py-1 font-semibold hover:bg-amber-500/30"
          >
            <RefreshCw className="h-3 w-3" />
            Retry Live API
          </button>
        </div>
      )}

      {/* Optional Back Link from Subscriptions */}
      {fromSubscriptions && (
        <Link
          href="/subscriptions"
          className="inline-flex items-center gap-2 text-xs font-bold text-[var(--foreground)] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Subscriptions</span>
        </Link>
      )}

      {/* Sticky-on-scroll-up Header & Filters */}
      <StickyHeaderBar className="space-y-4">
        <div>
          <h2 className="text-2xl font-bold text-[var(--foreground)]">
            {fromSubscriptions
              ? `${initialPlanParam ?? "Plan"} Subscribers`
              : "Gym Owners"}
          </h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            {fromSubscriptions
              ? "View all gym owners currently subscribed to this plan."
              : "Manage and monitor all gym accounts across the platform."}
          </p>
        </div>

        {/* Filter & Action Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-[300px]">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search gyms or owners..."
              className="h-10 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] pl-10 pr-4 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none focus:ring-1 focus:ring-[#F59E0B]"
            />
          </div>

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            aria-label="Filter by status"
            className="h-10 rounded-md border border-[var(--border)] bg-[var(--surface)] px-4 text-sm text-[var(--foreground)] focus:outline-none"
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt === "All" ? "Status: All" : opt}
              </option>
            ))}
          </select>

          {!fromSubscriptions && (
            <select
              value={selectedPlan}
              onChange={(e) => setSelectedPlan(e.target.value)}
              aria-label="Filter by plan"
              className="h-10 rounded-md border border-[var(--border)] bg-[var(--surface)] px-4 text-sm text-[var(--foreground)] focus:outline-none"
            >
              {PLAN_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt === "All" ? "Plan: All" : opt}
                </option>
              ))}
            </select>
          )}
        </div>

        {!fromSubscriptions && (
          <button
            type="button"
            onClick={() => setAddModalOpen(true)}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#161616] px-4 text-sm font-bold text-white transition-opacity hover:opacity-90 dark:bg-[#F59E0B] dark:text-black"
          >
            <Plus className="h-4 w-4" />
            <span>Add Gym Owner</span>
          </button>
        )}
        </div>
      </StickyHeaderBar>

      {/* Desktop Table (Sticky Column Header + Page Scroll) */}
      <div className="hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-[0_4px_12px_rgba(0,0,0,0.03)] lg:block">
        <StickyTableHeader className="grid grid-cols-12 items-center rounded-t-2xl border-b border-[var(--border)] bg-[var(--background)] px-6 py-4 text-xs font-bold tracking-wider text-[var(--foreground)]">
          <div className="col-span-3">GYM</div>
          <div className="col-span-3">OWNER</div>
          <div className="col-span-1 text-center">PLAN</div>
          <div className="col-span-2 text-center">STATUS</div>
          <div className="col-span-2 text-center">REVENUE</div>
          <div className="col-span-1 text-center">ACTIONS</div>
        </StickyTableHeader>

        {filteredGyms.length === 0 ? (
          <div className="p-10 text-center text-sm text-[var(--muted)]">
            No gyms found matching your search.
          </div>
        ) : (
          <div className="divide-y divide-[var(--border)]">
            {filteredGyms.map((gym, index) => {
              const statusStyle = getStatusColors(gym.status);
              const openUpwards =
                filteredGyms.length > 2 && index >= filteredGyms.length - 2;
              return (
                <div
                  key={gym.id}
                  onClick={() =>
                    router.push(`/gyms/${encodeURIComponent(gym.id)}`)
                  }
                  className="grid cursor-pointer grid-cols-12 items-center px-6 py-4 transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.02]"
                >
                  {/* Gym */}
                  <div className="col-span-3 flex min-w-0 items-center gap-3.5 pr-2">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--background)] text-xs font-bold text-[var(--muted)]">
                      {gym.initials}
                    </div>
                    <div className="min-w-0">
                      <HighlightedText
                        text={gym.gymName}
                        query={searchQuery}
                        className="block truncate text-[13px] font-bold text-[var(--foreground)]"
                      />
                      <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-[var(--muted)]">
                        <MapPin className="h-3 w-3 shrink-0" />
                        <span className="truncate">{gym.location}</span>
                      </p>
                    </div>
                  </div>

                  {/* Owner */}
                  <div className="col-span-3 flex min-w-0 items-center gap-3 pr-2">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--foreground)]/10 text-[var(--foreground)]">
                      {gym.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={gym.imageUrl}
                          alt={gym.ownerName}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <User className="h-3.5 w-3.5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <HighlightedText
                        text={gym.ownerName}
                        query={searchQuery}
                        className="block truncate text-[13px] font-medium text-[var(--foreground)]"
                      />
                      <p className="truncate text-xs text-[var(--muted)]">
                        {gym.email}
                      </p>
                    </div>
                  </div>

                  {/* Plan */}
                  <div className="col-span-1 flex justify-center">
                    <span
                      className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${getPlanColors(gym.plan)}`}
                    >
                      {gym.plan}
                    </span>
                  </div>

                  {/* Status */}
                  <div className="col-span-2 flex justify-center">
                    <span
                      className={`rounded-xl px-2.5 py-1 text-[11px] font-semibold ${statusStyle.pill}`}
                    >
                      {gym.status}
                    </span>
                  </div>

                  {/* Revenue */}
                  <div className="col-span-2 text-center font-mono text-[13px] text-[var(--foreground)]">
                    {gym.revenue}
                  </div>

                  {/* Actions */}
                  <div
                    data-gym-actions-menu
                    className="relative col-span-1 flex justify-center"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      aria-label={`Actions for ${gym.gymName}`}
                      onClick={() =>
                        setOpenActionId(
                          openActionId === gym.id ? null : gym.id,
                        )
                      }
                      className="rounded-lg p-1.5 text-[var(--muted)] hover:bg-black/5 hover:text-[var(--foreground)] dark:hover:bg-white/5"
                    >
                      <MoreHorizontal className="h-5 w-5" />
                    </button>

                    {openActionId === gym.id && (
                      <div
                        className={`absolute right-4 z-30 w-44 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] py-1 shadow-xl ${
                          openUpwards ? "bottom-9" : "top-9"
                        }`}
                      >
                        <Link
                          href={`/gyms/${encodeURIComponent(gym.id)}`}
                          onClick={() => setOpenActionId(null)}
                          className="flex items-center gap-2.5 px-3.5 py-2 text-xs text-[var(--foreground)] hover:bg-black/5 dark:hover:bg-white/5"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>View Details</span>
                        </Link>
                        <button
                          type="button"
                          onClick={() => void handleToggleSuspension(gym)}
                          className={`flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium hover:bg-black/5 dark:hover:bg-white/5 ${
                            gym.status === "Suspended" ||
                            gym.userStatus === "suspended"
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-red-500"
                          }`}
                        >
                          {gym.status === "Suspended" ||
                          gym.userStatus === "suspended" ? (
                            <>
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>Reactivate Account</span>
                            </>
                          ) : (
                            <>
                              <Ban className="h-3.5 w-3.5" />
                              <span>Suspend Account</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Mobile Cards */}
      <div className="space-y-4 lg:hidden">
        {filteredGyms.length === 0 ? (
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center text-sm text-[var(--muted)]">
            No gyms found matching your search.
          </div>
        ) : (
          filteredGyms.map((gym) => {
            const statusStyle = getStatusColors(gym.status);
            const isSuspended =
              gym.status === "Suspended" || gym.userStatus === "suspended";
            return (
              <div
                key={gym.id}
                onClick={() =>
                  router.push(`/gyms/${encodeURIComponent(gym.id)}`)
                }
                className="cursor-pointer rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 transition-colors hover:border-[#F59E0B]/50"
              >
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[var(--foreground)]/10 text-base font-bold text-[var(--foreground)]">
                    {gym.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={gym.imageUrl}
                        alt={gym.ownerName}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      gym.initials
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <HighlightedText
                      text={gym.gymName}
                      query={searchQuery}
                      className="block truncate text-base font-bold text-[var(--foreground)]"
                    />
                    <HighlightedText
                      text={gym.ownerName}
                      query={searchQuery}
                      className="mt-0.5 block truncate text-[13px] text-[var(--muted)]"
                    />
                  </div>
                  <ChevronRight className="h-5 w-5 shrink-0 text-[var(--muted)]" />
                </div>

                <div className="my-4 border-t border-[var(--border)]" />

                <div className="grid grid-cols-3 items-end gap-2">
                  <div>
                    <p className="text-[10px] font-bold text-[var(--muted)]">
                      PLAN
                    </p>
                    <span
                      className={`mt-1 inline-block rounded-md px-2 py-1 text-xs font-semibold ${getPlanColors(gym.plan)}`}
                    >
                      {gym.plan}
                    </span>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-[var(--muted)]">
                      REVENUE
                    </p>
                    <p className="mt-1 font-mono text-sm font-bold text-[var(--foreground)]">
                      {gym.revenue}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-bold text-[var(--muted)]">
                      STATUS
                    </p>
                    <p className="mt-1 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--foreground)]">
                      <span
                        className={`h-2 w-2 rounded-full ${statusStyle.dot}`}
                      />
                      <span>{gym.status}</span>
                    </p>
                  </div>
                </div>

                <div
                  className="mt-4 flex items-center justify-end gap-2 border-t border-[var(--border)] pt-3"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Link
                    href={`/gyms/${encodeURIComponent(gym.id)}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs font-semibold text-[var(--foreground)] hover:bg-black/5 dark:hover:bg-white/5"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>View Profile</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => void handleToggleSuspension(gym)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      isSuspended
                        ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                        : "bg-red-500/10 text-red-500"
                    }`}
                  >
                    {isSuspended ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Reactivate</span>
                      </>
                    ) : (
                      <>
                        <Ban className="h-3.5 w-3.5" />
                        <span>Suspend</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Add Gym Owner Modal */}
      <AddGymModal
        isOpen={addModalOpen}
        isPreview={isPreview}
        onClose={() => setAddModalOpen(false)}
        onGymAdded={(newGym) => setGyms((prev) => [newGym, ...prev])}
        onNotify={showToast}
      />

      {/* Toast */}
      {toast && (
        <div className="fixed right-6 bottom-6 z-50 rounded-xl bg-[#161616] px-4 py-3 text-xs font-semibold text-white shadow-xl dark:bg-[#F59E0B] dark:text-black">
          {toast}
        </div>
      )}
    </StickyScrollPage>
  );
}

export default function GymOwnersPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-full min-h-[400px] items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-300 border-t-[#F59E0B] dark:border-gray-700" />
        </div>
      }
    >
      <GymOwnersContent />
    </Suspense>
  );
}
