"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Clock,
  Dumbbell,
  Home,
  Megaphone,
  MoreVertical,
  Pencil,
  Tag,
  Trash2,
  TrendingDown,
  Users,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { ExpenseRecord, ExpenseStatus } from "@/types/expense";

export function ExpenseStatCards({
  totalExpenses,
  pendingExpenses,
}: {
  totalExpenses: number;
  pendingExpenses: number;
}) {
  return (
    <div className="grid max-w-[516px] grid-cols-1 gap-4 sm:grid-cols-2">
      {/* Total Expenses */}
      <div className="flex items-center gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[0_4px_20px_rgba(239,68,68,0.1)]">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-red-500/10 text-red-500">
          <TrendingDown className="h-6 w-6" />
        </div>
        <div className="min-w-0">
          <p className="text-sm text-[var(--muted)]">Total Expenses</p>
          <p className="mt-1 truncate text-2xl font-bold text-[var(--foreground)]">
            ₹{totalExpenses.toFixed(2)}
          </p>
        </div>
      </div>

      {/* Pending Bills */}
      <div className="flex items-center gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[0_4px_20px_rgba(249,115,22,0.1)]">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-orange-500/10 text-orange-600 dark:text-orange-400">
          <Clock className="h-6 w-6" />
        </div>
        <div className="min-w-0">
          <p className="text-sm text-[var(--muted)]">Pending Bills</p>
          <p className="mt-1 truncate text-2xl font-bold text-[var(--foreground)]">
            ₹{pendingExpenses.toFixed(2)}
          </p>
        </div>
      </div>
    </div>
  );
}

function getCategoryStyle(category: string): {
  Icon: LucideIcon;
  bgClass: string;
  textClass: string;
} {
  switch (category) {
    case "Rent":
      return {
        Icon: Home,
        bgClass: "bg-blue-500/10",
        textClass: "text-blue-600 dark:text-blue-400",
      };
    case "Equipment":
      return {
        Icon: Dumbbell,
        bgClass: "bg-purple-500/10",
        textClass: "text-purple-600 dark:text-purple-400",
      };
    case "Salary":
      return {
        Icon: Users,
        bgClass: "bg-teal-500/10",
        textClass: "text-teal-600 dark:text-teal-400",
      };
    case "Utilities":
      return {
        Icon: Zap,
        bgClass: "bg-amber-500/10",
        textClass: "text-amber-600 dark:text-amber-400",
      };
    case "Marketing":
      return {
        Icon: Megaphone,
        bgClass: "bg-pink-500/10",
        textClass: "text-pink-600 dark:text-pink-400",
      };
    default:
      return {
        Icon: Tag,
        bgClass: "bg-slate-500/10",
        textClass: "text-slate-600 dark:text-slate-400",
      };
  }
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

function isEditableExpense(expense: ExpenseRecord, nowMs: number): boolean {
  if (!nowMs) return false;
  const dt = new Date(expense.date).getTime();
  if (Number.isNaN(dt)) return false;
  const diffDays = (nowMs - dt) / (1000 * 60 * 60 * 24);
  const limit = expense.status === "Pending" ? 10 : 2;
  return diffDays <= limit;
}

function StatusPill({ status }: { status: ExpenseStatus }) {
  const isPaid = status === "Paid";
  const Icon = isPaid ? CheckCircle2 : Clock;
  const colorClass = isPaid
    ? "bg-green-500/10 text-green-600 dark:text-green-400"
    : "bg-orange-500/10 text-orange-600 dark:text-orange-400";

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
  expense,
  openId,
  setOpenId,
  onEdit,
  onDelete,
}: {
  expense: ExpenseRecord;
  openId: string | null;
  setOpenId: (id: string | null) => void;
  onEdit: (expense: ExpenseRecord) => void;
  onDelete: (expense: ExpenseRecord) => void;
}) {
  const isOpen = openId === expense.id;
  return (
    <div className="relative">
      <button
        type="button"
        aria-label="Expense actions"
        onClick={() => setOpenId(isOpen ? null : expense.id)}
        className="rounded-lg p-1.5 text-[var(--muted)] transition-colors hover:bg-[var(--foreground)]/10 hover:text-[var(--foreground)]"
      >
        <MoreVertical className="h-[18px] w-[18px]" />
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full z-20 mt-1 w-36 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1 shadow-lg">
          <button
            type="button"
            onClick={() => {
              setOpenId(null);
              onEdit(expense);
            }}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--foreground)]/5"
          >
            <Pencil className="h-3.5 w-3.5" />
            <span>Edit</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setOpenId(null);
              onDelete(expense);
            }}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-red-500 transition-colors hover:bg-red-500/10"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Delete</span>
          </button>
        </div>
      )}
    </div>
  );
}

export function ExpensesList({
  expenses,
  highlightId,
  referenceNowMs,
  onEdit,
  onDelete,
}: {
  expenses: ExpenseRecord[];
  highlightId: string | null;
  referenceNowMs: number;
  onEdit: (expense: ExpenseRecord) => void;
  onDelete: (expense: ExpenseRecord) => void;
}) {
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  if (expenses.length === 0) {
    return (
      <div className="flex min-h-[220px] items-center justify-center rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)]/50 text-sm text-[var(--muted)]">
        No expenses found for the selected filter.
      </div>
    );
  }

  return (
    <>
      {/* Desktop Table View */}
      <div className="hidden overflow-x-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)] lg:block">
        <div className="min-w-[800px]">
          <div className="grid grid-cols-[56px_minmax(180px,2fr)_minmax(110px,1fr)_minmax(110px,1fr)_minmax(110px,1fr)_minmax(110px,1fr)_48px] items-center gap-3 border-b border-[var(--border)] px-6 pb-2 pt-5 text-xs font-bold text-[var(--muted)]">
            <span />
            <span>Title</span>
            <span>Category</span>
            <span>Date</span>
            <span>Amount</span>
            <span>Status</span>
            <span />
          </div>

          <div className="divide-y divide-[var(--border)]/60 px-4 py-2">
            {expenses.map((expense) => {
              const { Icon, bgClass, textClass } = getCategoryStyle(
                expense.category,
              );
              const isHighlighted = highlightId === expense.id;
              const editable = isEditableExpense(expense, referenceNowMs);

              return (
                <div
                  key={expense.id}
                  className={`grid grid-cols-[56px_minmax(180px,2fr)_minmax(110px,1fr)_minmax(110px,1fr)_minmax(110px,1fr)_minmax(110px,1fr)_48px] items-center gap-3 rounded-xl px-2 py-3 transition-colors ${
                    isHighlighted
                      ? "bg-slate-800/10 dark:bg-[#CFFF50]/10"
                      : ""
                  }`}
                >
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl ${bgClass} ${textClass}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>

                  <p className="truncate text-base font-bold text-[var(--foreground)]">
                    {expense.title}
                  </p>

                  <div>
                    <span
                      className={`inline-block rounded-full px-2.5 py-1 text-xs font-medium ${bgClass} ${textClass}`}
                    >
                      {expense.category}
                    </span>
                  </div>

                  <span className="truncate text-sm text-[var(--foreground)]/75">
                    {formatDate(expense.date)}
                  </span>

                  <span className="truncate text-base font-bold text-[var(--foreground)]">
                    ₹{expense.amount.toFixed(2)}
                  </span>

                  <div>
                    <StatusPill status={expense.status} />
                  </div>

                  <div className="flex justify-end">
                    {editable && (
                      <ActionMenu
                        expense={expense}
                        openId={openMenuId}
                        setOpenId={setOpenMenuId}
                        onEdit={onEdit}
                        onDelete={onDelete}
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Mobile Card View */}
      <div className="space-y-4 lg:hidden">
        {expenses.map((expense) => {
          const { Icon, bgClass, textClass } = getCategoryStyle(
            expense.category,
          );
          const editable = isEditableExpense(expense, referenceNowMs);

          return (
            <div
              key={expense.id}
              className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4"
            >
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${bgClass} ${textClass}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base font-bold text-[var(--foreground)]">
                    {expense.title}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--muted)]">
                    {formatDate(expense.date)}
                  </p>
                </div>
                {editable && (
                  <ActionMenu
                    expense={expense}
                    openId={openMenuId}
                    setOpenId={setOpenMenuId}
                    onEdit={onEdit}
                    onDelete={onDelete}
                  />
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`inline-block rounded-full px-2.5 py-1 text-xs font-medium ${bgClass} ${textClass}`}
                >
                  {expense.category}
                </span>
                <span className="text-base font-bold text-[var(--foreground)]">
                  ₹{expense.amount.toFixed(2)}
                </span>
                <StatusPill status={expense.status} />
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
