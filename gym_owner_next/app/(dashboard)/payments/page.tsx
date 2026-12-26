"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Plus, RefreshCw } from "lucide-react";
import {
  createPaymentApi,
  deletePaymentApi,
  fetchMembers,
  fetchPayments,
  fetchPlans,
  updatePaymentApi,
} from "@/lib/api";
import { PREVIEW_MEMBERS } from "@/lib/preview-members";
import { PREVIEW_PLANS_LIST } from "@/lib/preview-plans";
import { buildPreviewPayments } from "@/lib/preview-payments";
import { PaymentFormModal } from "@/components/payments/payment-form-modal";
import {
  DeletePaymentConfirmModal,
  PaymentStatCards,
  TransactionsList,
} from "@/components/payments/payment-views";
import {
  StickyHeaderBar,
  StickyScrollPage,
} from "@/components/layout/sticky-page-header";
import { subscribeGymSocketEvent } from "@/lib/socket";
import type { Member } from "@/types/member";
import type { MembershipPlan } from "@/types/plan";
import type {
  PaymentFilterOption,
  PaymentFormInput,
  PaymentRecord,
} from "@/types/payment";

const FILTER_OPTIONS: PaymentFilterOption[] = [
  "All Time",
  "This Month",
  "This Week",
  "Custom",
];

function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function isoToLocalDateKey(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "";
  return toLocalDateKey(dt);
}

function PaymentsPageContent() {
  const searchParams = useSearchParams();
  const highlightId = searchParams.get("highlightId");

  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [plans, setPlans] = useState<MembershipPlan[]>([]);

  const [selectedFilter, setSelectedFilter] =
    useState<PaymentFilterOption>("All Time");
  const [customStartKey, setCustomStartKey] = useState("");
  const [customEndKey, setCustomEndKey] = useState("");

  const [todayDateKey, setTodayDateKey] = useState("");
  const [referenceNowMs, setReferenceNowMs] = useState(0);

  const [loading, setLoading] = useState(true);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [modalState, setModalState] = useState<{
    open: boolean;
    payment?: PaymentRecord | null;
  }>({ open: false, payment: null });
  const [deleteTarget, setDeleteTarget] = useState<PaymentRecord | null>(null);

  const [toast, setToast] = useState<{
    message: string;
    tone: "success" | "error";
  } | null>(null);

  const showToast = useCallback((message: string, tone: "success" | "error") => {
    setToast({ message, tone });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const loadAll = useCallback(async () => {
    try {
      const [pList, mList, planList] = await Promise.all([
        fetchPayments(),
        fetchMembers(),
        fetchPlans(),
      ]);
      setPayments(pList);
      setMembers(mList);
      setPlans(planList);
      setIsPreviewMode(false);
      setErrorMessage(null);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to load payments";
      setErrorMessage(msg === "NO_TOKEN" ? null : msg);
      setPayments(buildPreviewPayments());
      setMembers(PREVIEW_MEMBERS);
      setPlans(PREVIEW_PLANS_LIST);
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
      const now = new Date();
      const todayKey = toLocalDateKey(now);
      setTodayDateKey(todayKey);
      setReferenceNowMs(now.getTime());
      setCustomStartKey(todayKey);
      setCustomEndKey(todayKey);
      await loadAll();
    };
    init();
    const unsubscribe = subscribeGymSocketEvent((name) => {
      if (!active) return;
      if (name === "new_payment") {
        void loadAll();
      }
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [loadAll]);

  const filteredPayments = useMemo(() => {
    const filtered = payments.filter((p) => {
      if (selectedFilter === "All Time") return true;
      const key = isoToLocalDateKey(p.date);
      if (!key) return false;

      if (selectedFilter === "This Month" && todayDateKey) {
        return key.slice(0, 7) === todayDateKey.slice(0, 7);
      }
      if (selectedFilter === "This Week" && referenceNowMs) {
        const weekAgoKey = toLocalDateKey(
          new Date(referenceNowMs - 7 * 24 * 60 * 60 * 1000),
        );
        return key >= weekAgoKey;
      }
      if (selectedFilter === "Custom") {
        if (customStartKey && key < customStartKey) return false;
        if (customEndKey && key > customEndKey) return false;
        return true;
      }
      return true;
    });

    return [...filtered].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
    );
  }, [
    payments,
    selectedFilter,
    todayDateKey,
    referenceNowMs,
    customStartKey,
    customEndKey,
  ]);

  const totalRevenue = useMemo(
    () =>
      filteredPayments
        .filter((p) => p.status === "Completed")
        .reduce((sum, p) => sum + p.amount, 0),
    [filteredPayments],
  );

  const pendingRevenue = useMemo(
    () =>
      filteredPayments
        .filter((p) => p.status === "Pending")
        .reduce((sum, p) => sum + p.amount, 0),
    [filteredPayments],
  );

  const handleSavePayment = async (
    input: PaymentFormInput,
    existing?: PaymentRecord | null,
  ) => {
    try {
      if (isPreviewMode) {
        if (existing) {
          const updated: PaymentRecord = { ...existing, ...input };
          setPayments((prev) =>
            prev.map((p) => (p.id === existing.id ? updated : p)),
          );
          showToast("Payment updated successfully!", "success");
        } else {
          const created: PaymentRecord = {
            ...input,
            id: `pay-${Date.now()}`,
            createdAt: new Date().toISOString(),
          };
          setPayments((prev) => [created, ...prev]);
          showToast("Payment added successfully!", "success");
        }
        return;
      }

      if (existing) {
        await updatePaymentApi({ ...existing, ...input });
        showToast("Payment updated successfully!", "success");
      } else {
        await createPaymentApi(input);
        showToast("Payment added successfully!", "success");
      }
      const refreshed = await fetchPayments();
      setPayments(refreshed);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to save payment";
      showToast(msg, "error");
      throw err;
    }
  };

  const handleConfirmDelete = async (payment: PaymentRecord) => {
    setDeleteTarget(null);
    try {
      if (isPreviewMode) {
        setPayments((prev) => prev.filter((p) => p.id !== payment.id));
        showToast("Payment deleted.", "success");
        return;
      }

      await deletePaymentApi(payment.id);
      const refreshed = await fetchPayments();
      setPayments(refreshed);
      showToast("Payment deleted.", "success");
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to delete payment";
      showToast(msg, "error");
    }
  };

  const handleRetryLive = async () => {
    setLoading(true);
    setErrorMessage(null);
    await loadAll();
  };

  const deleteMemberName =
    members.find((m) => m.id === deleteTarget?.memberId)?.name ??
    "Deleted Member";

  return (
    <StickyScrollPage className="shrink-0 p-6">
      {isPreviewMode && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-300">
          <span>
            {errorMessage
              ? `Live API unavailable (${errorMessage}) — showing UI preview data.`
              : "UI Preview Mode — sign in or set a JWT in localStorage ('token') to load live payments."}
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
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-bold text-[var(--foreground)]">
            Payments
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Manage transactions and revenue
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalState({ open: true, payment: null })}
          className="inline-flex items-center gap-2 rounded-xl bg-slate-800 px-5 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90 dark:bg-[#CFFF50] dark:text-black"
        >
          <Plus className="h-[18px] w-[18px]" />
          <span>Add Payment</span>
        </button>
      </div>

      {loading ? (
        <div className="flex min-h-[320px] flex-1 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-[var(--border)] border-t-[#6366F1]" />
        </div>
      ) : (
        <>
          {/* Stat Cards */}
          <div className="mt-6">
            <PaymentStatCards
              totalRevenue={totalRevenue}
              pendingRevenue={pendingRevenue}
            />
          </div>

          {/* Section Title + Date Filter */}
          <StickyHeaderBar className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-lg font-bold text-[var(--foreground)]">
              Recent Transactions
            </h2>

            <div className="flex flex-wrap items-center gap-2">
              {selectedFilter === "Custom" && (
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="date"
                    aria-label="Filter start date"
                    value={customStartKey}
                    min="2020-01-01"
                    onChange={(e) => setCustomStartKey(e.target.value)}
                    className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs text-[var(--foreground)] focus:outline-none"
                  />
                  <span className="text-xs text-[var(--muted)]">-</span>
                  <input
                    type="date"
                    aria-label="Filter end date"
                    value={customEndKey}
                    min="2020-01-01"
                    onChange={(e) => setCustomEndKey(e.target.value)}
                    className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs text-[var(--foreground)] focus:outline-none"
                  />
                </div>
              )}

              <select
                aria-label="Filter payments by date range"
                value={selectedFilter}
                onChange={(e) =>
                  setSelectedFilter(e.target.value as PaymentFilterOption)
                }
                className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--foreground)] focus:outline-none"
              >
                {FILTER_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </StickyHeaderBar>

          {/* Transactions Table / Cards */}
          <div className="mt-2">
            <TransactionsList
              payments={filteredPayments}
              members={members}
              plans={plans}
              highlightId={highlightId}
              referenceNowMs={referenceNowMs}
              onEdit={(payment) =>
                setModalState({ open: true, payment })
              }
              onRequestDelete={(payment) => setDeleteTarget(payment)}
            />
          </div>
        </>
      )}

      {/* Add / Edit Payment Modal */}
      {modalState.open && (
        <PaymentFormModal
          members={members}
          todayDateKey={todayDateKey}
          paymentToEdit={modalState.payment}
          onClose={() => setModalState({ open: false, payment: null })}
          onSave={handleSavePayment}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <DeletePaymentConfirmModal
          payment={deleteTarget}
          memberName={deleteMemberName}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={handleConfirmDelete}
        />
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 rounded-xl px-4 py-3 text-sm font-medium text-white shadow-lg ${
            toast.tone === "success" ? "bg-[#10B981]" : "bg-red-500"
          }`}
        >
          {toast.message}
        </div>
      )}
    </StickyScrollPage>
  );
}

export default function PaymentsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-full min-h-[320px] items-center justify-center p-6">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-[var(--border)] border-t-[#6366F1]" />
        </div>
      }
    >
      <PaymentsPageContent />
    </Suspense>
  );
}
