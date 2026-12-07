"use client";

import { useState } from "react";
import {
  Banknote,
  CheckCircle2,
  Clock,
  CreditCard,
  DollarSign,
  Landmark,
  MoreVertical,
  Smartphone,
  XCircle,
} from "lucide-react";
import type { Member } from "@/types/member";
import type { MembershipPlan } from "@/types/plan";
import type { PaymentMethod, PaymentRecord, PaymentStatus } from "@/types/payment";

interface StatCardsProps {
  totalRevenue: number;
  pendingRevenue: number;
}

export function PaymentStatCards({
  totalRevenue,
  pendingRevenue,
}: StatCardsProps) {
  return (
    <div className="grid max-w-[516px] grid-cols-1 gap-4 sm:grid-cols-2">
      {/* Total Revenue */}
      <div className="flex items-center gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[0_4px_20px_rgba(34,197,94,0.1)]">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-green-500/10 text-green-600 dark:text-green-400">
          <DollarSign className="h-6 w-6" />
        </div>
        <div className="min-w-0">
          <p className="text-sm text-[var(--muted)]">Total Revenue</p>
          <p className="mt-1 truncate text-2xl font-bold text-[var(--foreground)]">
            ₹{totalRevenue.toFixed(2)}
          </p>
        </div>
      </div>

      {/* Pending Payments */}
      <div className="flex items-center gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[0_4px_20px_rgba(249,115,22,0.1)]">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-orange-500/10 text-orange-600 dark:text-orange-400">
          <Clock className="h-6 w-6" />
        </div>
        <div className="min-w-0">
          <p className="text-sm text-[var(--muted)]">Pending Payments</p>
          <p className="mt-1 truncate text-2xl font-bold text-[var(--foreground)]">
            ₹{pendingRevenue.toFixed(2)}
          </p>
        </div>
      </div>
    </div>
  );
}

interface TransactionsListProps {
  payments: PaymentRecord[];
  members: Member[];
  plans: MembershipPlan[];
  highlightId: string | null;
  referenceNowMs: number;
  onEdit: (payment: PaymentRecord) => void;
  onRequestDelete: (payment: PaymentRecord) => void;
}

function normalizeHex(hex?: string): string {
  const cleaned = (hex || "").trim();
  return /^#[0-9A-Fa-f]{6}$/.test(cleaned) ? cleaned : "#6366F1";
}

function hexToRgba(hex: string, alpha: number): string {
  const valid = normalizeHex(hex).slice(1);
  const r = Number.parseInt(valid.slice(0, 2), 16);
  const g = Number.parseInt(valid.slice(2, 4), 16);
  const b = Number.parseInt(valid.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function formatDate(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  });
}

function isEditablePayment(payment: PaymentRecord, nowMs: number): boolean {
  if (!nowMs) return false;
  const dt = new Date(payment.date).getTime();
  if (Number.isNaN(dt)) return false;
  const diffDays = (nowMs - dt) / (1000 * 60 * 60 * 24);
  const limit = payment.status === "Pending" ? 10 : 2;
  return diffDays <= limit;
}

function MethodPill({ method }: { method: PaymentMethod }) {
  const Icon =
    method === "Cash"
      ? Banknote
      : method === "Card"
        ? CreditCard
        : method === "Bank Transfer"
          ? Landmark
          : Smartphone;

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--foreground)]/[0.06] px-3 py-1.5 text-xs font-medium text-[var(--foreground)]/80">
      <Icon className="h-3.5 w-3.5 shrink-0 text-[var(--muted)]" />
      <span className="truncate">{method}</span>
    </span>
  );
}

function StatusPill({ status }: { status: PaymentStatus }) {
  const config =
    status === "Completed"
      ? {
          colorClass: "bg-green-500/10 text-green-600 dark:text-green-400",
          Icon: CheckCircle2,
        }
      : status === "Pending"
        ? {
            colorClass: "bg-orange-500/10 text-orange-600 dark:text-orange-400",
            Icon: Clock,
          }
        : {
            colorClass: "bg-red-500/10 text-red-600 dark:text-red-400",
            Icon: XCircle,
          };

  const { Icon, colorClass } = config;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${colorClass}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <span>{status}</span>
    </span>
  );
}

function ActionMenu({
  payment,
  openId,
  setOpenId,
  onEdit,
  onRequestDelete,
}: {
  payment: PaymentRecord;
  openId: string | null;
  setOpenId: (id: string | null) => void;
  onEdit: (payment: PaymentRecord) => void;
  onRequestDelete: (payment: PaymentRecord) => void;
}) {
  const isOpen = openId === payment.id;
  return (
    <div className="relative">
      <button
        type="button"
        aria-label="Payment actions"
        onClick={() => setOpenId(isOpen ? null : payment.id)}
        className="rounded-lg p-1.5 text-[var(--muted)] transition-colors hover:bg-[var(--foreground)]/10 hover:text-[var(--foreground)]"
      >
        <MoreVertical className="h-[18px] w-[18px]" />
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full z-20 mt-1 w-40 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1 shadow-lg">
          <button
            type="button"
            onClick={() => {
              setOpenId(null);
              onEdit(payment);
            }}
            className="flex w-full items-center rounded-lg px-3 py-2 text-left text-xs font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--foreground)]/5"
          >
            Edit Payment
          </button>
          <button
            type="button"
            onClick={() => {
              setOpenId(null);
              onRequestDelete(payment);
            }}
            className="flex w-full items-center rounded-lg px-3 py-2 text-left text-xs font-medium text-red-500 transition-colors hover:bg-red-500/10"
          >
            Delete Payment
          </button>
        </div>
      )}
    </div>
  );
}

export function TransactionsList({
  payments,
  members,
  plans,
  highlightId,
  referenceNowMs,
  onEdit,
  onRequestDelete,
}: TransactionsListProps) {
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  const memberMap = new Map(members.map((m) => [m.id, m]));
  const planMap = new Map(plans.map((p) => [p.name, p]));

  if (payments.length === 0) {
    return (
      <div className="flex min-h-[220px] items-center justify-center rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)]/50 text-sm text-[var(--muted)]">
        No transactions found for the selected filter.
      </div>
    );
  }

  return (
    <>
      {/* Desktop Table View (>= 900px / lg) */}
      <div className="hidden overflow-x-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)] lg:block">
        <div className="min-w-[820px]">
          <div className="grid grid-cols-[56px_minmax(180px,2fr)_minmax(110px,1fr)_minmax(110px,1fr)_minmax(115px,1fr)_minmax(110px,1fr)_minmax(150px,1fr)] items-center gap-3 border-b border-[var(--border)] px-6 pb-2 pt-5 text-xs font-bold text-[var(--muted)]">
            <span />
            <span>Member</span>
            <span>Plan</span>
            <span>Date</span>
            <span>Method</span>
            <span>Amount</span>
            <span className="text-right">Status</span>
          </div>

          <div className="divide-y divide-[var(--border)]/60 px-4 py-2">
            {payments.map((payment) => {
              const member = memberMap.get(payment.memberId);
              const memberName = member?.name ?? "Deleted Member";
              const memberEmail = member?.email ?? "";
              const planName = member?.membershipPlan ?? "—";
              const planColor = normalizeHex(
                planMap.get(planName)?.colorHex ?? "#6366F1",
              );
              const isHighlighted = highlightId === payment.id;
              const editable = isEditablePayment(payment, referenceNowMs);

              return (
                <div
                  key={payment.id}
                  className={`grid grid-cols-[48px_minmax(180px,2fr)_minmax(110px,1fr)_minmax(110px,1fr)_minmax(115px,1fr)_minmax(110px,1fr)_minmax(150px,1fr)] items-center gap-3 rounded-xl px-2 py-3 transition-colors ${
                    isHighlighted
                      ? "bg-slate-800/10 dark:bg-[#CFFF50]/10"
                      : ""
                  }`}
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-800/10 text-sm font-bold text-slate-800 dark:bg-[#CFFF50]/15 dark:text-[#CFFF50]">
                    {(memberName.charAt(0) || "?").toUpperCase()}
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-base font-bold text-[var(--foreground)]">
                      {memberName}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-[var(--muted)]">
                      {memberEmail}
                    </p>
                  </div>

                  <div className="min-w-0">
                    <span
                      className="inline-block max-w-full truncate rounded-full px-2.5 py-1 text-xs font-medium"
                      style={{
                        backgroundColor: hexToRgba(planColor, 0.12),
                        color: planColor,
                      }}
                    >
                      {planName}
                    </span>
                  </div>

                  <span className="truncate text-sm text-[var(--foreground)]/75">
                    {formatDate(payment.date)}
                  </span>

                  <div className="min-w-0">
                    <MethodPill method={payment.paymentMethod} />
                  </div>

                  <span className="truncate text-base font-bold text-[var(--foreground)]">
                    {payment.currency || "₹"}
                    {payment.amount.toFixed(2)}
                  </span>

                  <div className="flex items-center justify-end gap-2">
                    <StatusPill status={payment.status} />
                    {editable && (
                      <ActionMenu
                        payment={payment}
                        openId={openMenuId}
                        setOpenId={setOpenMenuId}
                        onEdit={onEdit}
                        onRequestDelete={onRequestDelete}
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Mobile Cards View (< 900px) */}
      <div className="space-y-4 lg:hidden">
        {payments.map((payment) => {
          const member = memberMap.get(payment.memberId);
          const memberName = member?.name ?? "Deleted Member";
          const memberEmail = member?.email ?? "";
          const planName = member?.membershipPlan ?? "—";
          const planColor = normalizeHex(
            planMap.get(planName)?.colorHex ?? "#6366F1",
          );
          const editable = isEditablePayment(payment, referenceNowMs);

          return (
            <div
              key={payment.id}
              className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-800/10 text-sm font-bold text-slate-800 dark:bg-[#CFFF50]/15 dark:text-[#CFFF50]">
                  {(memberName.charAt(0) || "?").toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base font-bold text-[var(--foreground)]">
                    {memberName}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-[var(--muted)]">
                    {memberEmail}
                  </p>
                </div>
                {editable && (
                  <ActionMenu
                    payment={payment}
                    openId={openMenuId}
                    setOpenId={setOpenMenuId}
                    onEdit={onEdit}
                    onRequestDelete={onRequestDelete}
                  />
                )}
              </div>

              <div className="mt-4 flex items-center justify-between gap-2">
                <span
                  className="inline-block max-w-[180px] truncate rounded-full px-2.5 py-1 text-xs font-medium"
                  style={{
                    backgroundColor: hexToRgba(planColor, 0.12),
                    color: planColor,
                  }}
                >
                  {planName}
                </span>
                <span className="text-xs text-[var(--muted)]">
                  {formatDate(payment.date)}
                </span>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <MethodPill method={payment.paymentMethod} />
                <div className="flex items-center gap-3">
                  <span className="text-base font-bold text-[var(--foreground)]">
                    {payment.currency || "₹"}
                    {payment.amount.toFixed(2)}
                  </span>
                  <StatusPill status={payment.status} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

export function DeletePaymentConfirmModal({
  payment,
  memberName,
  onCancel,
  onConfirm,
}: {
  payment: PaymentRecord;
  memberName: string;
  onCancel: () => void;
  onConfirm: (payment: PaymentRecord) => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-payment-title"
    >
      <div className="w-full max-w-[380px] rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-xl">
        <h3
          id="delete-payment-title"
          className="text-lg font-bold text-[var(--foreground)]"
        >
          Delete Payment
        </h3>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Are you sure you want to delete this payment record for{" "}
          <span className="font-semibold text-[var(--foreground)]">
            {memberName}
          </span>
          ?
        </p>
        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl px-4 py-2 text-sm font-medium text-[var(--muted)] transition-colors hover:bg-[var(--foreground)]/5"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onConfirm(payment)}
            className="rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}
