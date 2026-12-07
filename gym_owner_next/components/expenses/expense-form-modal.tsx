"use client";

import { useState, type FormEvent } from "react";
import { AlertTriangle, Info, X } from "lucide-react";
import type {
  ExpenseCategory,
  ExpenseFormInput,
  ExpenseRecord,
  ExpenseStatus,
} from "@/types/expense";

interface ExpenseFormModalProps {
  todayDateKey: string;
  expenseToEdit?: ExpenseRecord | null;
  onClose: () => void;
  onSave: (
    input: ExpenseFormInput,
    existing?: ExpenseRecord | null,
  ) => Promise<void>;
}

const CATEGORIES: ExpenseCategory[] = [
  "Rent",
  "Equipment",
  "Salary",
  "Utilities",
  "Marketing",
];
const STATUSES: ExpenseStatus[] = ["Paid", "Pending"];

function isoToDateInput(iso?: string): string {
  if (!iso) return "";
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "";
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, "0");
  const d = String(dt.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function ExpenseFormModal({
  todayDateKey,
  expenseToEdit,
  onClose,
  onSave,
}: ExpenseFormModalProps) {
  const isEditing = Boolean(expenseToEdit);

  const [title, setTitle] = useState(expenseToEdit?.title ?? "");
  const [amount, setAmount] = useState(
    expenseToEdit ? String(expenseToEdit.amount) : "",
  );
  const [currency, setCurrency] = useState("₹");
  const [dateKey, setDateKey] = useState(
    expenseToEdit ? isoToDateInput(expenseToEdit.date) : todayDateKey,
  );
  const [category, setCategory] = useState<string>(
    expenseToEdit?.category ?? "Rent",
  );
  const [status, setStatus] = useState<ExpenseStatus>(
    expenseToEdit?.status ?? "Paid",
  );

  const [saving, setSaving] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    const parsedAmount = Number.parseFloat(amount.trim());

    if (!trimmedTitle) {
      setValidationError("Please enter an expense title.");
      return;
    }
    if (!amount.trim() || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setValidationError("Please enter a valid expense amount.");
      return;
    }

    const chosenDate = dateKey || todayDateKey;
    const [y, m, d] = chosenDate.split("-").map(Number);
    const isoDate = new Date(Date.UTC(y, (m || 1) - 1, d || 1)).toISOString();

    setValidationError(null);
    setSaving(true);
    try {
      await onSave(
        {
          title: trimmedTitle,
          amount: parsedAmount,
          date: isoDate,
          category,
          status,
        },
        expenseToEdit,
      );
      onClose();
    } catch {
      // Parent handles toast
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="expense-modal-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-[420px] flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-5 pb-3">
          <h2
            id="expense-modal-title"
            className="text-[20px] font-bold text-[var(--foreground)]"
          >
            {isEditing ? "Edit Expense" : "Add Expense"}
          </h2>
          <button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[var(--muted)] transition-colors hover:bg-[var(--foreground)]/10 hover:text-[var(--foreground)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="overflow-y-auto px-6 pb-6">
          <div className="space-y-4">
            {/* Blue 2-day rule info banner */}
            <div className="flex items-center gap-2 rounded-lg bg-blue-500/10 p-3 text-xs text-blue-600 dark:text-blue-400">
              <Info className="h-4 w-4 shrink-0" />
              <span>
                You can update this record for up to 2 days after creation.
              </span>
            </div>

            {validationError && (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-600 dark:text-red-400">
                {validationError}
              </div>
            )}

            {/* Title */}
            <div>
              <label className="mb-1.5 block text-xs font-bold text-[var(--foreground)]">
                Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Electric Bill"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)]/50 px-3.5 py-2.5 text-sm text-[var(--foreground)] focus:border-[#6366F1] focus:outline-none"
                required
              />
            </div>

            {/* Amount */}
            <div>
              <label className="mb-1.5 block text-xs font-bold text-[var(--foreground)]">
                Amount
              </label>
              <div className="flex overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--background)]/50 focus-within:border-[#6366F1]">
                <select
                  aria-label="Currency"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="border-r border-[var(--border)] bg-transparent px-3 py-2.5 text-sm font-bold text-[var(--foreground)] focus:outline-none"
                >
                  <option value="₹">₹</option>
                  <option value="$">$</option>
                </select>
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full bg-transparent px-3.5 py-2.5 text-sm text-[var(--foreground)] focus:outline-none"
                  required
                />
              </div>
            </div>

            {/* Date */}
            <div>
              <label className="mb-1.5 block text-xs font-bold text-[var(--foreground)]">
                Date
              </label>
              <input
                type="date"
                value={dateKey}
                min="2020-01-01"
                max={todayDateKey}
                onChange={(e) => setDateKey(e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)]/50 px-3.5 py-2.5 text-sm text-[var(--foreground)] focus:border-[#6366F1] focus:outline-none"
              />
            </div>

            {/* Category & Status */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-[var(--foreground)]">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-sm text-[var(--foreground)] focus:border-[#6366F1] focus:outline-none"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-[var(--foreground)]">
                  Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ExpenseStatus)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-sm text-[var(--foreground)] focus:border-[#6366F1] focus:outline-none"
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Pending 10-day notice */}
            {status === "Pending" && (
              <div className="flex items-center gap-2 rounded-lg bg-orange-500/10 p-3 text-xs text-orange-600 dark:text-orange-400">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>
                  Since status is Pending, you can change or update this until
                  10 days only.
                </span>
              </div>
            )}
          </div>

          <div className="mt-7">
            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-xl bg-slate-800 py-3.5 text-sm font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-60 dark:bg-[#CFFF50] dark:text-black"
            >
              {saving ? "Saving..." : "Save Expense"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
