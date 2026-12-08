"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { RefreshCw, Search } from "lucide-react";
import { fetchAllGyms } from "@/lib/api";
import { PREVIEW_GYMS_LIST } from "@/lib/preview-data";
import {
  StickyHeaderBar,
  StickyScrollPage,
  StickyTableHeader,
} from "@/components/layout/sticky-page-header";
import type { SuperadminGymRow } from "@/types/superadmin";

const PLAN_OPTIONS = ["All", "Basic", "Pro", "Enterprise"];

function formatShortDate(raw: string): string {
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return "—";
  return `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()}`;
}

function getStatusBadgeClass(status: string): string {
  switch (status) {
    case "Active":
      return "bg-[#D1FAE5] text-[#065F46]";
    case "Pending":
      return "bg-[#FEF3C7] text-[#92400E]";
    case "Trial":
      return "bg-blue-100 text-blue-800";
    default:
      return "bg-[#FEE2E2] text-[#991B1B]";
  }
}

export default function SubscriptionsPage() {
  const router = useRouter();
  const [gyms, setGyms] = useState<SuperadminGymRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [isPreview, setIsPreview] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPlan, setSelectedPlan] = useState("All");

  const loadSubscriptions = useCallback(async () => {
    try {
      const token = window.localStorage.getItem("token");
      if (!token) {
        setGyms(PREVIEW_GYMS_LIST);
        setIsPreview(true);
        return;
      }
      const list = await fetchAllGyms();
      setGyms(list);
      setIsPreview(false);
      setErrorMessage(null);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to load subscriptions",
      );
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
        await loadSubscriptions();
      }
    };
    void init();
    return () => {
      active = false;
    };
  }, [loadSubscriptions]);

  const filteredGyms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return gyms.filter((gym) => {
      if (selectedPlan !== "All" && gym.plan !== selectedPlan) {
        return false;
      }
      if (!q) return true;
      return (
        gym.gymName.toLowerCase().includes(q) ||
        gym.ownerName.toLowerCase().includes(q)
      );
    });
  }, [gyms, searchQuery, selectedPlan]);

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
              : "UI Preview Mode — sign in via /login or set a Superadmin JWT in localStorage ('token') to view live subscriptions."}
          </span>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              void loadSubscriptions();
            }}
            className="inline-flex items-center gap-1 rounded-md bg-amber-500/20 px-2.5 py-1 font-semibold hover:bg-amber-500/30"
          >
            <RefreshCw className="h-3 w-3" />
            Retry Live API
          </button>
        </div>
      )}

      {/* Sticky-on-scroll-up Header & Filter Bar */}
      <StickyHeaderBar className="space-y-4">
        <div>
          <h2 className="text-2xl font-bold text-[var(--foreground)]">
            Active Subscriptions
          </h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Manage and monitor all active subscriptions across the platform.
          </p>
        </div>

        {/* Action / Filter Bar */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-[300px]">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search gym or owner..."
              className="h-10 w-full rounded-md bg-[var(--background)] pl-10 pr-4 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none focus:ring-1 focus:ring-[#F59E0B]"
            />
          </div>

          <select
            value={selectedPlan}
            onChange={(e) => setSelectedPlan(e.target.value)}
            aria-label="Filter by subscription plan"
            className="h-10 rounded-md bg-[var(--background)] px-3.5 text-sm text-[var(--foreground)] focus:outline-none"
          >
            {PLAN_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt === "All" ? "Plan: All" : opt}
              </option>
            ))}
          </select>
        </div>
        </div>
      </StickyHeaderBar>

      {/* Desktop Data Table (Sticky Column Header + Page Scroll) */}
      <div className="hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-[0_4px_12px_rgba(0,0,0,0.03)] lg:block">
        <StickyTableHeader className="grid grid-cols-12 items-center rounded-t-2xl border-b border-[var(--border)] bg-[var(--background)] px-6 py-4 text-xs font-bold tracking-wider text-[var(--foreground)] uppercase">
          <div className="col-span-3">Gym Name</div>
          <div className="col-span-3">Owner</div>
          <div className="col-span-2">Plan</div>
          <div className="col-span-1 text-center">Active Members</div>
          <div className="col-span-2 text-center">Status</div>
          <div className="col-span-1 text-right">Registered</div>
        </StickyTableHeader>

        {filteredGyms.length === 0 ? (
          <div className="p-10 text-center text-sm text-[var(--muted)]">
            No subscriptions match your filter.
          </div>
        ) : (
          <div className="divide-y divide-[var(--border)]">
            {filteredGyms.map((gym) => (
              <div
                key={gym.id}
                onClick={() =>
                  router.push(`/gyms/${encodeURIComponent(gym.id)}`)
                }
                className="grid cursor-pointer grid-cols-12 items-center px-6 py-4 text-sm transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.02]"
              >
                <div className="col-span-3 truncate pr-2 font-semibold text-[var(--foreground)]">
                  {gym.gymName}
                </div>
                <div className="col-span-3 truncate pr-2 text-[var(--foreground)]/85">
                  {gym.ownerName}
                </div>
                <div className="col-span-2">
                  <span className="inline-block rounded-xl bg-[#F59E0B]/10 px-2.5 py-1 text-xs font-bold text-[#F59E0B]">
                    {gym.plan}
                  </span>
                </div>
                <div className="col-span-1 text-center font-medium text-[var(--foreground)]">
                  {gym.activeMembers}
                </div>
                <div className="col-span-2 flex justify-center">
                  <span
                    className={`rounded-xl px-2.5 py-1 text-xs font-semibold ${getStatusBadgeClass(gym.status)}`}
                  >
                    {gym.status}
                  </span>
                </div>
                <div className="col-span-1 text-right text-xs text-[var(--muted)]">
                  {formatShortDate(gym.registeredAt)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Mobile Cards */}
      <div className="space-y-4 lg:hidden">
        {filteredGyms.length === 0 ? (
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center text-sm text-[var(--muted)]">
            No subscriptions match your filter.
          </div>
        ) : (
          filteredGyms.map((gym) => (
            <Link
              key={gym.id}
              href={`/gyms/${encodeURIComponent(gym.id)}`}
              className="block rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 transition-colors hover:border-[#F59E0B]/50"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="truncate text-base font-bold text-[var(--foreground)]">
                  {gym.gymName}
                </h3>
                <span
                  className={`shrink-0 rounded-xl px-2.5 py-1 text-xs font-semibold ${getStatusBadgeClass(gym.status)}`}
                >
                  {gym.status}
                </span>
              </div>

              <p className="mt-2 text-sm text-[var(--muted)]">
                Owner: {gym.ownerName}
              </p>

              <div className="mt-4 grid grid-cols-3 items-end gap-2">
                <div>
                  <p className="text-[10px] font-bold text-[var(--muted)]">
                    PLAN
                  </p>
                  <span className="mt-1 inline-block rounded-xl bg-[#F59E0B]/10 px-2 py-1 text-xs font-bold text-[#F59E0B]">
                    {gym.plan}
                  </span>
                </div>

                <div>
                  <p className="text-[10px] font-bold text-[var(--muted)]">
                    MEMBERS
                  </p>
                  <p className="mt-1 text-sm font-bold text-[var(--foreground)]">
                    {gym.activeMembers}
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-[10px] font-bold text-[var(--muted)]">
                    REGISTERED
                  </p>
                  <p className="mt-1 text-[13px] font-bold text-[var(--foreground)]">
                    {formatShortDate(gym.registeredAt)}
                  </p>
                </div>
              </div>
            </Link>
          ))
        )}
      </div>
    </StickyScrollPage>
  );
}
