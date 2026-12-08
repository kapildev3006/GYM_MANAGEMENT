"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { TopMetricsRow } from "@/components/dashboard/top-metrics-row";
import { ChartsRow } from "@/components/dashboard/charts-row";
import { ListsRow } from "@/components/dashboard/lists-row";
import { BottomActionsRow } from "@/components/dashboard/bottom-actions";
import { fetchSuperadminDashboard } from "@/lib/api";
import { PREVIEW_DASHBOARD_DATA } from "@/lib/preview-data";
import type { SuperadminDashboardData } from "@/types/superadmin";

export default function SuperadminDashboardPage() {
  const [data, setData] = useState<SuperadminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [isPreview, setIsPreview] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    try {
      const token = window.localStorage.getItem("token");
      if (!token) {
        setData(PREVIEW_DASHBOARD_DATA);
        setIsPreview(true);
        return;
      }
      const stats = await fetchSuperadminDashboard();
      setData(stats);
      setIsPreview(false);
      setErrorMessage(null);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to load dashboard data",
      );
      setData(PREVIEW_DASHBOARD_DATA);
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
        await loadDashboard();
      }
    };
    void init();
    return () => {
      active = false;
    };
  }, [loadDashboard]);

  if (loading || !data) {
    return (
      <div className="flex h-full min-h-[400px] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-300 border-t-[#F59E0B] dark:border-gray-700" />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-4">
      {isPreview && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-300">
          <span>
            {errorMessage
              ? `Live API unavailable (${errorMessage}) — showing UI Preview Mode.`
              : "UI Preview Mode — sign in via /login or set a Superadmin JWT in localStorage ('token') to view live platform stats."}
          </span>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              void loadDashboard();
            }}
            className="inline-flex items-center gap-1 rounded-md bg-amber-500/20 px-2.5 py-1 font-semibold hover:bg-amber-500/30"
          >
            <RefreshCw className="h-3 w-3" />
            Retry Live API
          </button>
        </div>
      )}

      <TopMetricsRow data={data} />
      <ChartsRow data={data} />
      <ListsRow data={data} />
      <BottomActionsRow />
    </div>
  );
}
