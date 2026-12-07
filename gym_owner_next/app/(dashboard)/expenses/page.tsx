"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Plus, RefreshCw } from "lucide-react";
import {
  createExpenseApi,
  deleteExpenseApi,
  fetchExpenses,
  updateExpenseApi,
} from "@/lib/api";
import { buildPreviewExpenses } from "@/lib/preview-expenses";
import { ExpenseFormModal } from "@/components/expenses/expense-form-modal";
import {
  ExpensesList,
  ExpenseStatCards,
} from "@/components/expenses/expense-views";
import type {
  ExpenseFilterOption,
  ExpenseFormInput,
  ExpenseRecord,
} from "@/types/expense";

const FILTER_OPTIONS: ExpenseFilterOption[] = [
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

function ExpensesPageContent() {
  const searchParams = useSearchParams();
  const highlightId = searchParams.get("highlightId");

  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [selectedFilter, setSelectedFilter] =
    useState<ExpenseFilterOption>("All Time");
  const [customStartKey, setCustomStartKey] = useState("");
  const [customEndKey, setCustomEndKey] = useState("");

  const [todayDateKey, setTodayDateKey] = useState("");
  const [referenceNowMs, setReferenceNowMs] = useState(0);

  const [loading, setLoading] = useState(true);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [modalState, setModalState] = useState<{
    open: boolean;
    expense?: ExpenseRecord | null;
  }>({ open: false, expense: null });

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
      const token = window.localStorage.getItem("token");
      if (!token) {
        setExpenses(buildPreviewExpenses());
        setIsPreviewMode(true);
        return;
      }

      const list = await fetchExpenses();
      setExpenses(list);
      setIsPreviewMode(false);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to load expenses";
      setErrorMessage(msg);
      setExpenses(buildPreviewExpenses());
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
    return () => {
      active = false;
    };
  }, [loadAll]);

  const filteredExpenses = useMemo(() => {
    const filtered = expenses.filter((e) => {
      if (selectedFilter === "All Time") return true;
      const key = isoToLocalDateKey(e.date);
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
    expenses,
    selectedFilter,
    todayDateKey,
    referenceNowMs,
    customStartKey,
    customEndKey,
  ]);

  const totalExpenses = useMemo(
    () =>
      filteredExpenses
        .filter((e) => e.status === "Paid")
        .reduce((sum, e) => sum + e.amount, 0),
    [filteredExpenses],
  );

  const pendingExpenses = useMemo(
    () =>
      filteredExpenses
        .filter((e) => e.status === "Pending")
        .reduce((sum, e) => sum + e.amount, 0),
    [filteredExpenses],
  );

  const handleSaveExpense = async (
    input: ExpenseFormInput,
    existing?: ExpenseRecord | null,
  ) => {
    try {
      if (isPreviewMode) {
        if (existing) {
          const updated: ExpenseRecord = { ...existing, ...input };
          setExpenses((prev) =>
            prev.map((e) => (e.id === existing.id ? updated : e)),
          );
          showToast("Expense updated successfully!", "success");
        } else {
          const created: ExpenseRecord = {
            ...input,
            id: `exp-${Date.now()}`,
            createdAt: new Date().toISOString(),
          };
          setExpenses((prev) => [created, ...prev]);
          showToast("Expense added successfully!", "success");
        }
        return;
      }

      if (existing) {
        await updateExpenseApi({ ...existing, ...input });
        showToast("Expense updated successfully!", "success");
      } else {
        await createExpenseApi(input);
        showToast("Expense added successfully!", "success");
      }
      const refreshed = await fetchExpenses();
      setExpenses(refreshed);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to save expense";
      showToast(msg, "error");
      throw err;
    }
  };

  const handleDeleteExpense = async (expense: ExpenseRecord) => {
    try {
      if (isPreviewMode) {
        setExpenses((prev) => prev.filter((e) => e.id !== expense.id));
        showToast("Expense deleted.", "success");
        return;
      }

      await deleteExpenseApi(expense.id);
      const refreshed = await fetchExpenses();
      setExpenses(refreshed);
      showToast("Expense deleted.", "success");
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to delete expense";
      showToast(msg, "error");
    }
  };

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
              : "UI Preview Mode — sign in or set a JWT in localStorage ('token') to load live expenses."}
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
            Expenses
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Manage outgoing costs and overheads
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalState({ open: true, expense: null })}
          className="inline-flex items-center gap-2 rounded-xl bg-slate-800 px-5 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90 dark:bg-[#CFFF50] dark:text-black"
        >
          <Plus className="h-[18px] w-[18px]" />
          <span>Add Expense</span>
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
            <ExpenseStatCards
              totalExpenses={totalExpenses}
              pendingExpenses={pendingExpenses}
            />
          </div>

          {/* Section Title + Date Filter */}
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-lg font-bold text-[var(--foreground)]">
              Recent Expenses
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
                aria-label="Filter expenses by date range"
                value={selectedFilter}
                onChange={(e) =>
                  setSelectedFilter(e.target.value as ExpenseFilterOption)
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
          </div>

          {/* Expenses Table / Cards */}
          <div className="mt-4">
            <ExpensesList
              expenses={filteredExpenses}
              highlightId={highlightId}
              referenceNowMs={referenceNowMs}
              onEdit={(expense) => setModalState({ open: true, expense })}
              onDelete={handleDeleteExpense}
            />
          </div>
        </>
      )}

      {/* Add / Edit Expense Modal */}
      {modalState.open && (
        <ExpenseFormModal
          todayDateKey={todayDateKey}
          expenseToEdit={modalState.expense}
          onClose={() => setModalState({ open: false, expense: null })}
          onSave={handleSaveExpense}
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
    </div>
  );
}

export default function ExpensesPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-full min-h-[320px] items-center justify-center p-6">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-[var(--border)] border-t-[#6366F1]" />
        </div>
      }
    >
      <ExpensesPageContent />
    </Suspense>
  );
}
