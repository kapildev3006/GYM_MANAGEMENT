"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { fetchSuperadminFinance } from "@/lib/api";
import { PREVIEW_FINANCE_DATA } from "@/lib/preview-data";
import {
  InvoicesTabView,
  PaymentsTabView,
  TransactionsTabView,
} from "@/components/finance/finance-views";
import { StickyScrollPage } from "@/components/layout/sticky-page-header";
import type { SuperadminFinanceData } from "@/types/superadmin";

type FinanceTab = 0 | 1 | 2;

const TABS: Array<{ id: FinanceTab; label: string }> = [
  { id: 0, label: "Payments" },
  { id: 1, label: "Invoices" },
  { id: 2, label: "Transactions" },
];

function FinanceContent() {
  const searchParams = useSearchParams();
  const rawTab = searchParams.get("tab");
  const initialTab: FinanceTab =
    rawTab === "1" || rawTab === "invoices"
      ? 1
      : rawTab === "2" || rawTab === "transactions"
        ? 2
        : 0;

  const [activeTab, setActiveTab] = useState<FinanceTab>(initialTab);
  const [financeData, setFinanceData] = useState<SuperadminFinanceData | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [isPreview, setIsPreview] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3000);
  }, []);

  const loadFinance = useCallback(async () => {
    try {
      const token = window.localStorage.getItem("token");
      if (!token) {
        setFinanceData(PREVIEW_FINANCE_DATA);
        setIsPreview(true);
        return;
      }
      const res = await fetchSuperadminFinance();
      setFinanceData(res);
      setIsPreview(false);
      setErrorMessage(null);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to load finance data",
      );
      setFinanceData(PREVIEW_FINANCE_DATA);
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
        await loadFinance();
      }
    };
    void init();
    return () => {
      active = false;
    };
  }, [loadFinance]);

  if (loading || !financeData) {
    return (
      <div className="flex h-full min-h-[400px] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-300 border-t-[#F59E0B] dark:border-gray-700" />
      </div>
    );
  }

  const headerAndTabs = (
    <div className="space-y-4">
      <div>
        <h2 className="text-2xl font-bold text-[var(--foreground)]">
          Finance &amp; Billing
        </h2>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Manage payments, invoices, and platform transactions.
        </p>
      </div>

      {/* Tab Switcher */}
      <div className="grid grid-cols-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-1">
        {TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-md py-2.5 text-sm transition-colors ${
                active
                  ? "bg-[var(--foreground)]/10 font-bold text-[var(--foreground)]"
                  : "font-medium text-[var(--muted)] hover:text-[var(--foreground)]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <StickyScrollPage className="shrink-0 space-y-4 pb-6">
      {isPreview && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-300">
          <span>
            {errorMessage
              ? `Live API unavailable (${errorMessage}) — showing UI Preview Mode.`
              : "UI Preview Mode — sign in via /login or set a Superadmin JWT in localStorage ('token') to view live platform billing."}
          </span>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              void loadFinance();
            }}
            className="inline-flex items-center gap-1 rounded-md bg-amber-500/20 px-2.5 py-1 font-semibold hover:bg-amber-500/30"
          >
            <RefreshCw className="h-3 w-3" />
            Retry Live API
          </button>
        </div>
      )}

      {/* Active Tab View (Sticky-on-scroll-up Header+Tabs+Toolbar & Sticky Column Header) */}
      {activeTab === 0 && (
        <PaymentsTabView
          payments={financeData.recentPayments}
          headerSlot={headerAndTabs}
          onNotify={showToast}
        />
      )}
      {activeTab === 1 && (
        <InvoicesTabView
          invoices={financeData.invoices}
          headerSlot={headerAndTabs}
          onNotify={showToast}
        />
      )}
      {activeTab === 2 && (
        <TransactionsTabView
          transactions={financeData.transactions}
          headerSlot={headerAndTabs}
          onNotify={showToast}
        />
      )}

      {toast && (
        <div className="fixed right-6 bottom-6 z-50 rounded-xl bg-[#161616] px-4 py-3 text-xs font-semibold text-white shadow-xl dark:bg-[#F59E0B] dark:text-black">
          {toast}
        </div>
      )}
    </StickyScrollPage>
  );
}

export default function FinancePage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-full min-h-[400px] items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-300 border-t-[#F59E0B] dark:border-gray-700" />
        </div>
      }
    >
      <FinanceContent />
    </Suspense>
  );
}
