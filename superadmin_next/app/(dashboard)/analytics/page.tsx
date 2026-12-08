"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ArrowUpRight,
  DollarSign,
  Dumbbell,
  RefreshCw,
  TrendingUp,
} from "lucide-react";
import { fetchSuperadminDashboard } from "@/lib/api";
import { PREVIEW_DASHBOARD_DATA } from "@/lib/preview-data";
import {
  AnalyticsRevenueCard,
  NewSignupsChartCard,
  PlanDistributionCard,
} from "@/components/analytics/analytics-charts";
import {
  StickyHeaderBar,
  StickyScrollPage,
} from "@/components/layout/sticky-page-header";
import type { SuperadminDashboardData } from "@/types/superadmin";

export default function AnalyticsPage() {
  const [data, setData] = useState<SuperadminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [isPreview, setIsPreview] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3000);
  }, []);

  const loadAnalytics = useCallback(async () => {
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
        err instanceof Error ? err.message : "Failed to load analytics data",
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
        await loadAnalytics();
      }
    };
    void init();
    return () => {
      active = false;
    };
  }, [loadAnalytics]);

  if (loading || !data) {
    return (
      <div className="flex h-full min-h-[400px] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-300 border-t-[#F59E0B] dark:border-gray-700" />
      </div>
    );
  }

  const newSignupsCount = data.signups.reduce((sum, val) => sum + val, 0);

  const kpis = [
    {
      title: "Total Revenue (MRR)",
      value: `$${Math.round(data.mrr).toLocaleString("en-US")}`,
      trend: "+12.5%",
      icon: DollarSign,
      iconClass: "text-emerald-500",
      iconBg: "bg-emerald-500/10",
    },
    {
      title: "Active Gyms",
      value: data.activeGyms.toLocaleString("en-US"),
      trend: "+8",
      icon: Dumbbell,
      iconClass: "text-[#3B82F6]",
      iconBg: "bg-[#3B82F6]/10",
    },
    {
      title: "New Signups (30d)",
      value: newSignupsCount.toLocaleString("en-US"),
      trend: "+15%",
      icon: TrendingUp,
      iconClass: "text-orange-500",
      iconBg: "bg-orange-500/10",
    },
  ];

  return (
    <StickyScrollPage className="shrink-0 space-y-5 pb-6">
      {isPreview && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-300">
          <span>
            {errorMessage
              ? `Live API unavailable (${errorMessage}) — showing UI Preview Mode.`
              : "UI Preview Mode — sign in via /login or set a Superadmin JWT in localStorage ('token') to view live analytics."}
          </span>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              void loadAnalytics();
            }}
            className="inline-flex items-center gap-1 rounded-md bg-amber-500/20 px-2.5 py-1 font-semibold hover:bg-amber-500/30"
          >
            <RefreshCw className="h-3 w-3" />
            Retry Live API
          </button>
        </div>
      )}

      {/* Sticky-on-scroll-up Header */}
      <StickyHeaderBar>
        <div>
          <h2 className="text-2xl font-bold text-[var(--foreground)]">
            Analytics Overview
          </h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Platform growth and performance metrics.
          </p>
        </div>
      </StickyHeaderBar>

      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.title}
              className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-[var(--muted)]">
                  {kpi.title}
                </span>
                <span className={`rounded-lg p-2 ${kpi.iconBg}`}>
                  <Icon className={`h-5 w-5 ${kpi.iconClass}`} />
                </span>
              </div>

              <div className="mt-4 flex items-end gap-3">
                <span className="text-[28px] font-bold leading-none text-[var(--foreground)]">
                  {kpi.value}
                </span>
                <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-500/10 px-2 py-1 text-xs font-bold text-emerald-500">
                  <ArrowUpRight className="h-3 w-3" />
                  <span>{kpi.trend}</span>
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Middle Row: Revenue Overview (2/3) + Plan Distribution (1/3) */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <AnalyticsRevenueCard
            mrr={data.mrr}
            revenueTrend={data.revenueTrend}
            onNotify={showToast}
          />
        </div>
        <div className="xl:col-span-1">
          <PlanDistributionCard distribution={data.planDistribution} />
        </div>
      </div>

      {/* Bottom Row: Weekly Signups */}
      <NewSignupsChartCard signups={data.signups} />

      {toast && (
        <div className="fixed right-6 bottom-6 z-50 rounded-xl bg-[#161616] px-4 py-3 text-xs font-semibold text-white shadow-xl dark:bg-[#F59E0B] dark:text-black">
          {toast}
        </div>
      )}
    </StickyScrollPage>
  );
}
