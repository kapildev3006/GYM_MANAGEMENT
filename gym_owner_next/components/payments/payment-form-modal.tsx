"use client";

import { useMemo, useState, type FormEvent } from "react";
import { AlertTriangle, Info, Search, X } from "lucide-react";
import type { Member } from "@/types/member";
import type {
  PaymentFormInput,
  PaymentMethod,
  PaymentRecord,
  PaymentStatus,
} from "@/types/payment";

interface PaymentFormModalProps {
  members: Member[];
  todayDateKey: string;
  paymentToEdit?: PaymentRecord | null;
  onClose: () => void;
  onSave: (
    input: PaymentFormInput,
    existing?: PaymentRecord | null,
  ) => Promise<void>;
}

const METHODS: PaymentMethod[] = ["Cash", "Card", "UPI", "Bank Transfer"];
const STATUSES: PaymentStatus[] = ["Completed", "Pending", "Failed"];

function isoToDateInput(iso?: string): string {
  if (!iso) return "";
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "";
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, "0");
  const d = String(dt.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function PaymentFormModal({
  members,
  todayDateKey,
  paymentToEdit,
  onClose,
  onSave,
}: PaymentFormModalProps) {
  const isEditing = Boolean(paymentToEdit);

  const [selectedMemberId, setSelectedMemberId] = useState(
    paymentToEdit?.memberId ?? "",
  );
  const [memberSearch, setMemberSearch] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const [amount, setAmount] = useState(
    paymentToEdit ? String(paymentToEdit.amount) : "",
  );
  const [currency, setCurrency] = useState(paymentToEdit?.currency || "₹");
  const [dateKey, setDateKey] = useState(
    paymentToEdit ? isoToDateInput(paymentToEdit.date) : todayDateKey,
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    paymentToEdit?.paymentMethod ?? "Cash",
  );
  const [status, setStatus] = useState<PaymentStatus>(
    paymentToEdit?.status ?? "Completed",
  );

  const [saving, setSaving] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const selectedMember = useMemo(
    () => members.find((m) => m.id === selectedMemberId) ?? null,
    [members, selectedMemberId],
  );

  const filteredMembers = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    if (!q) return members;
    return members.filter(
      (m) =>
        m.name.toLowerCase().includes(q) || m.email.toLowerCase().includes(q),
    );
  }, [members, memberSearch]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const parsedAmount = Number.parseFloat(amount.trim());
    if (!selectedMemberId) {
      setValidationError("Please select a member.");
      return;
    }
    if (!amount.trim() || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setValidationError("Please enter a valid payment amount.");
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
          memberId: selectedMemberId,
          amount: parsedAmount,
          currency,
          date: isoDate,
          paymentMethod,
          status,
          description: paymentToEdit?.description ?? "Membership fee",
        },
        paymentToEdit,
      );
      onClose();
    } catch {
      // Parent handles error toast
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-modal-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-[420px] flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-5 pb-3">
          <h2
            id="payment-modal-title"
            className="text-[20px] font-bold text-[var(--foreground)]"
          >
            {isEditing ? "Edit Payment" : "Add Payment"}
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

        {/* Form Body */}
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

            {/* Member Selector / Read-only */}
            <div>
              <label className="mb-1.5 block text-xs font-bold text-[var(--foreground)]">
                Member
              </label>

              {isEditing ? (
                <input
                  type="text"
                  readOnly
                  value={selectedMember?.name ?? "Deleted Member"}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--foreground)]/[0.04] px-4 py-2.5 text-sm text-[var(--foreground)] opacity-80 focus:outline-none"
                />
              ) : (
                <div className="relative">
                  <div className="flex items-center rounded-xl border border-[var(--border)] bg-[var(--background)]/50 px-3">
                    <Search className="mr-2 h-4 w-4 shrink-0 text-[var(--muted)]" />
                    <input
                      type="text"
                      value={
                        dropdownOpen
                          ? memberSearch
                          : selectedMember?.name ?? memberSearch
                      }
                      onFocus={() => {
                        setDropdownOpen(true);
                        setMemberSearch("");
                      }}
                      onChange={(e) => {
                        setMemberSearch(e.target.value);
                        setDropdownOpen(true);
                      }}
                      placeholder="Select or search member..."
                      className="w-full bg-transparent py-2.5 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none"
                    />
                  </div>

                  {dropdownOpen && (
                    <div className="absolute left-0 right-0 z-20 mt-1 max-h-48 overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1 shadow-lg">
                      {filteredMembers.length === 0 ? (
                        <p className="px-3 py-2 text-xs text-[var(--muted)]">
                          No matching members
                        </p>
                      ) : (
                        filteredMembers.map((member) => (
                          <button
                            key={member.id}
                            type="button"
                            onClick={() => {
                              setSelectedMemberId(member.id);
                              setMemberSearch(member.name);
                              setDropdownOpen(false);
                            }}
                            className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-[var(--foreground)]/5 ${
                              selectedMemberId === member.id
                                ? "bg-slate-800/10 font-semibold dark:bg-[#CFFF50]/10"
                                : ""
                            }`}
                          >
                            <span className="truncate text-[var(--foreground)]">
                              {member.name}
                            </span>
                            <span className="ml-2 shrink-0 text-[11px] text-[var(--muted)]">
                              {member.membershipPlan}
                            </span>
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Amount + Currency */}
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

            {/* Method & Status */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-[var(--foreground)]">
                  Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) =>
                    setPaymentMethod(e.target.value as PaymentMethod)
                  }
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-sm text-[var(--foreground)] focus:border-[#6366F1] focus:outline-none"
                >
                  {METHODS.map((method) => (
                    <option key={method} value={method}>
                      {method}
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
                  onChange={(e) => setStatus(e.target.value as PaymentStatus)}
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

            {/* Pending Warning Banner */}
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

          {/* Submit */}
          <div className="mt-7">
            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-xl bg-slate-800 py-3.5 text-sm font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-60 dark:bg-[#CFFF50] dark:text-black"
            >
              {saving ? "Saving..." : "Save Payment"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
