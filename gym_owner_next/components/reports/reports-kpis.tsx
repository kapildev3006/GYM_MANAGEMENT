"use client";

import {
  ChevronRight,
  IndianRupee,
  PieChart,
  TrendingDown,
  User,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import type { ReportsSummary } from "@/types/report";

export type DrilldownModalType =
  | "revenue"
  | "expense"
  | "netProfit"
  | "members"
  | null;

function formatInr(amount: number): string {
  return amount.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatShortDate(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function ReportsKpiRow({
  summary,
  onSelectModal,
}: {
  summary: ReportsSummary;
  onSelectModal: (modal: DrilldownModalType) => void;
}) {
  const cards: Array<{
    title: string;
    value: string;
    Icon: LucideIcon;
    iconClass: string;
    modal: DrilldownModalType;
  }> = [
    {
      title: "Total Revenue",
      value: `₹${formatInr(summary.totalRevenue)}`,
      Icon: IndianRupee,
      iconClass: "bg-green-500/10 text-green-600 dark:text-green-400",
      modal: "revenue",
    },
    {
      title: "Total Expenses",
      value: `₹${formatInr(summary.totalExpenses)}`,
      Icon: TrendingDown,
      iconClass: "bg-red-500/10 text-red-500",
      modal: "expense",
    },
    {
      title: "Net Profit",
      value: `₹${formatInr(summary.netProfit)}`,
      Icon: PieChart,
      iconClass: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
      modal: "netProfit",
    },
    {
      title: "Active Members",
      value: String(summary.activeMembersCount),
      Icon: Users,
      iconClass: "bg-orange-500/10 text-orange-600 dark:text-orange-400",
      modal: "members",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.Icon;
        return (
          <button
            key={card.title}
            type="button"
            onClick={() => onSelectModal(card.modal)}
            className="flex flex-col items-start gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 text-left transition-all hover:border-[var(--foreground)]/20 hover:shadow-sm sm:flex-row sm:items-center sm:gap-4 sm:p-6"
          >
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${card.iconClass}`}
            >
              <Icon className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm text-[var(--muted)]">
                {card.title}
              </p>
              <p className="mt-1 truncate text-xl font-bold text-[var(--foreground)] sm:text-2xl">
                {card.value}
              </p>
            </div>
          </button>
        );
      })}
    </div>
  );
}

export function ReportsDrilldownModal({
  modalType,
  summary,
  onClose,
  onNavigate,
}: {
  modalType: DrilldownModalType;
  summary: ReportsSummary;
  onClose: () => void;
  onNavigate: (href: string) => void;
}) {
  if (!modalType) return null;

  const title =
    modalType === "revenue"
      ? "Recent Revenue Details"
      : modalType === "expense"
        ? "Recent Expense Details"
        : modalType === "netProfit"
          ? "Net Profit Summary"
          : "Active Members";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reports-drilldown-title"
    >
      <div
        className={`flex max-h-[85vh] w-full flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xl ${
          modalType === "netProfit" ? "max-w-[420px]" : "max-w-[520px]"
        }`}
      >
        <div className="flex items-center justify-between border-b border-[var(--border)] px-6 py-4">
          <h3
            id="reports-drilldown-title"
            className="text-lg font-bold text-[var(--foreground)]"
          >
            {title}
          </h3>
          <button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            className="rounded-lg p-1 text-[var(--muted)] hover:bg-[var(--foreground)]/10 hover:text-[var(--foreground)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {modalType === "revenue" && (
            summary.recentRevenues.length === 0 ? (
              <p className="py-12 text-center text-sm text-[var(--muted)]">
                No recent revenue data
              </p>
            ) : (
              <div className="space-y-1">
                {summary.recentRevenues.map((payment) => (
                  <button
                    key={payment.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      onNavigate(`/payments?highlightId=${payment.id}`);
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-[var(--foreground)]/5"
                  >
                    <IndianRupee className="h-5 w-5 shrink-0 text-green-600 dark:text-green-400" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[var(--foreground)]">
                        Amount: ₹{payment.amount}
                      </p>
                      <p className="text-xs text-[var(--muted)]">
                        Date: {formatShortDate(payment.date)} • Method:{" "}
                        {payment.paymentMethod}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )
          )}

          {modalType === "expense" && (
            summary.recentExpenses.length === 0 ? (
              <p className="py-12 text-center text-sm text-[var(--muted)]">
                No recent expense data
              </p>
            ) : (
              <div className="space-y-1">
                {summary.recentExpenses.map((expense) => (
                  <button
                    key={expense.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      onNavigate(`/expenses?highlightId=${expense.id}`);
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-[var(--foreground)]/5"
                  >
                    <TrendingDown className="h-5 w-5 shrink-0 text-red-500" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[var(--foreground)]">
                        {expense.title} - ₹{expense.amount}
                      </p>
                      <p className="text-xs text-[var(--muted)]">
                        Date: {formatShortDate(expense.date)} • Category:{" "}
                        {expense.category}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )
          )}

          {modalType === "netProfit" && (
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate("/payments");
                }}
                className="flex w-full items-center justify-between rounded-xl px-3 py-3 text-sm transition-colors hover:bg-[var(--foreground)]/5"
              >
                <span className="text-[var(--foreground)]">Total Revenue</span>
                <span className="flex items-center gap-2 font-bold text-green-600 dark:text-green-400">
                  ₹{summary.totalRevenue.toFixed(2)}
                  <ChevronRight className="h-4 w-4 text-[var(--muted)]" />
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate("/expenses");
                }}
                className="flex w-full items-center justify-between rounded-xl px-3 py-3 text-sm transition-colors hover:bg-[var(--foreground)]/5"
              >
                <span className="text-[var(--foreground)]">Total Expenses</span>
                <span className="flex items-center gap-2 font-bold text-red-500">
                  ₹{summary.totalExpenses.toFixed(2)}
                  <ChevronRight className="h-4 w-4 text-[var(--muted)]" />
                </span>
              </button>

              <div className="my-2 border-t border-[var(--border)]" />

              <div className="flex items-center justify-between px-3 py-2 text-sm">
                <span className="font-bold text-[var(--foreground)]">
                  Net Profit
                </span>
                <span className="font-bold text-blue-600 dark:text-blue-400">
                  ₹{summary.netProfit.toFixed(2)}
                </span>
              </div>
            </div>
          )}

          {modalType === "members" && (
            summary.activeMembersList.length === 0 ? (
              <p className="py-12 text-center text-sm text-[var(--muted)]">
                No active members
              </p>
            ) : (
              <div className="space-y-1">
                {summary.activeMembersList.map((member) => (
                  <button
                    key={member.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      onNavigate(`/members?highlightId=${member.id}`);
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-[var(--foreground)]/5"
                  >
                    <User className="h-5 w-5 shrink-0 text-orange-500" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[var(--foreground)]">
                        {member.name}
                      </p>
                      <p className="text-xs text-[var(--muted)]">
                        Plan: {member.membershipPlan} • Joined:{" "}
                        {formatShortDate(member.joinDate)}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )
          )}
        </div>

        <div className="flex justify-end border-t border-[var(--border)] px-6 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-4 py-1.5 text-sm font-medium text-[var(--muted)] transition-colors hover:bg-[var(--foreground)]/5 hover:text-[var(--foreground)]"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
