"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { StatCardsRow } from "@/components/dashboard/stat-cards-row";
import { ChartsRow } from "@/components/dashboard/charts-row";
import { ListsRow } from "@/components/dashboard/lists-row";
import { BottomActionsRow } from "@/components/dashboard/bottom-actions";
import { fetchDashboardStats } from "@/lib/api";
import { subscribeGymSocketEvent } from "@/lib/socket";
import { PREVIEW_DASHBOARD_DATA } from "@/lib/preview-data";
import type { DashboardData } from "@/types/dashboard";

interface DashboardClientProps {
  initialMode: "live" | "unauthenticated" | "error";
  initialData: DashboardData | null;
  initialError?: string;
}

export function DashboardClient({
  initialMode,
  initialData,
  initialError,
}: DashboardClientProps) {
  const [data, setData] = useState<DashboardData | null>(
    initialMode === "live" && initialData ? initialData : PREVIEW_DASHBOARD_DATA,
  );
  const [loading, setLoading] = useState(false);
  const [isPreview, setIsPreview] = useState(initialMode !== "live");
  const [errorMessage, setErrorMessage] = useState<string | null>(
    initialError ?? null,
  );

  const fetchAndSetDashboard = useCallback(async () => {
    try {
      const stats = await fetchDashboardStats();
      setData(stats);
      setIsPreview(false);
      setErrorMessage(null);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to load dashboard data";
      setErrorMessage(msg === "NO_TOKEN" ? null : msg);
      setData(PREVIEW_DASHBOARD_DATA);
      setIsPreview(true);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    await fetchAndSetDashboard();
  }, [fetchAndSetDashboard]);

  useEffect(() => {
    let active = true;
    const init = async () => {
      await Promise.resolve();
      if (!active) return;
      if (
        initialMode !== "live" &&
        typeof window !== "undefined" &&
        window.localStorage.getItem("token")
      ) {
        await fetchAndSetDashboard();
      }
    };
    void init();

    const unsubscribe = subscribeGymSocketEvent((name) => {
      if (!active) return;
      if (
        name === "member_updated" ||
        name === "new_payment" ||
        name === "attendance_updated"
      ) {
        void fetchAndSetDashboard();
      }
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [fetchAndSetDashboard, initialMode]);

  if (loading) {
    return (
      <div className="flex h-full min-h-[400px] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-300 border-t-slate-800 dark:border-gray-700 dark:border-t-[#CFFF50]" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex h-full min-h-[400px] items-center justify-center text-sm text-[var(--muted)]">
        Failed to load dashboard data
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      {isPreview && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-300">
          <span>
            {errorMessage
              ? `Live API unavailable (${errorMessage}) — showing UI preview data.`
              : "UI Preview Mode — sign in via /login to load live backend stats."}
          </span>
          <button
            type="button"
            onClick={loadDashboard}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 px-2.5 py-1 font-semibold hover:bg-amber-500/10"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Retry Live API</span>
          </button>
        </div>
      )}

      <StatCardsRow data={data} />
      <ChartsRow data={data} />
      <ListsRow data={data} />
      <BottomActionsRow />
    </div>
  );
}
