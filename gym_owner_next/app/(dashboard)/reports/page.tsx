"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { fetchExpenses, fetchMembers, fetchPayments } from "@/lib/api";
import { buildPreviewExpenses } from "@/lib/preview-expenses";
import { PREVIEW_MEMBERS } from "@/lib/preview-members";
import { buildPreviewPayments } from "@/lib/preview-payments";
import { buildReportsSummary } from "@/lib/reports";
import {
  CashFlowChartCard,
  ExpensesBreakdownCard,
} from "@/components/reports/reports-charts";
import {
  ReportsDrilldownModal,
  ReportsKpiRow,
  type DrilldownModalType,
} from "@/components/reports/reports-kpis";
import type { ExpenseRecord } from "@/types/expense";
import type { Member } from "@/types/member";
import type { PaymentRecord } from "@/types/payment";
import type { ReportsTimeFilter } from "@/types/report";

export default function ReportsPage() {
  const router = useRouter();

  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [timeFilter, setTimeFilter] =
    useState<ReportsTimeFilter>("6 Months");
  const [referenceNowMs, setReferenceNowMs] = useState(0);
  const [activeModal, setActiveModal] = useState<DrilldownModalType>(null);

  const [loading, setLoading] = useState(true);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    try {
      const token = window.localStorage.getItem("token");
      if (!token) {
        setPayments(buildPreviewPayments());
        setExpenses(buildPreviewExpenses());
        setMembers(PREVIEW_MEMBERS);
        setIsPreviewMode(true);
        return;
      }

      const [pList, eList, mList] = await Promise.all([
        fetchPayments(),
        fetchExpenses(),
        fetchMembers(),
      ]);
      setPayments(pList);
      setExpenses(eList);
      setMembers(mList);
      setIsPreviewMode(false);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to load reports data";
      setErrorMessage(msg);
      setPayments(buildPreviewPayments());
      setExpenses(buildPreviewExpenses());
      setMembers(PREVIEW_MEMBERS);
      setIsPreviewMode(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const init = async () => {
      await Promise.resolve();
      if (!active) return;
      setReferenceNowMs(Date.now());
      await loadAll();
    };
    init();
    return () => {
      active = false;
    };
  }, [loadAll]);

  const summary = useMemo(
    () =>
      buildReportsSummary({
        payments,
        expenses,
        members,
        timeFilter,
        referenceNowMs,
      }),
    [payments, expenses, members, timeFilter, referenceNowMs],
  );

  const handleRetryLive = async () => {
    setLoading(true);
    setErrorMessage(null);
    await loadAll();
  };

  return (
    <div className="flex h-full flex-col overflow-y-auto p-6">
      {isPreviewMode && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-300">
          <span>
            {errorMessage
              ? `Live API unavailable (${errorMessage}) — showing UI preview data.`
              : "UI Preview Mode — sign in or set a JWT in localStorage ('token') to load live analytics."}
          </span>
          <button
            type="button"
            onClick={handleRetryLive}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 font-medium transition-colors hover:bg-amber-500/25"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry Live API
          </button>
        </div>
      )}

      {/* Header */}
      <div>
        <h1 className="text-[24px] font-bold text-[var(--foreground)]">
          Reports &amp; Analytics
        </h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Financial and operational performance at a glance
        </p>
      </div>

      {loading ? (
        <div className="flex min-h-[320px] flex-1 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-[var(--border)] border-t-[#6366F1]" />
        </div>
      ) : (
        <>
          {/* KPI Row */}
          <div className="mt-8">
            <ReportsKpiRow
              summary={summary}
              onSelectModal={(modal) => setActiveModal(modal)}
            />
          </div>

          {/* Charts Row */}
          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <CashFlowChartCard
                monthlyData={summary.monthlyData}
                timeFilter={timeFilter}
                onChangeTimeFilter={setTimeFilter}
              />
            </div>

            <div className="lg:col-span-1">
              <ExpensesBreakdownCard
                expensesByCategory={summary.expensesByCategory}
              />
            </div>
          </div>
        </>
      )}

      <ReportsDrilldownModal
        modalType={activeModal}
        summary={summary}
        onClose={() => setActiveModal(null)}
        onNavigate={(href) => router.push(href)}
      />
    </div>
  );
}
