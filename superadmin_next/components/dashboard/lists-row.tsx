"use client";

import Link from "next/link";
import {
  Activity,
  CheckCircle2,
  ChevronRight,
  Clock,
  MoreVertical,
  User,
  UserPlus,
  Wallet,
  XCircle,
} from "lucide-react";
import type { SuperadminDashboardData } from "@/types/superadmin";

function getPlanBadgeStyle(plan: string): string {
  const normalized = plan.replace(/ Plan$/i, "").toLowerCase();
  if (normalized === "pro") return "bg-[#D3E2FF] text-[#0055FF]";
  if (normalized === "enterprise") return "bg-[#E0E7FF] text-[#4338CA]";
  if (normalized === "basic") return "bg-[#F3E8FF] text-[#7E22CE]";
  return "bg-amber-100 text-amber-800";
}

function getInvoiceStatusStyle(status: string) {
  if (status === "Paid" || status === "Completed" || status === "Success") {
    return {
      pill: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
      dot: "bg-emerald-500",
      Icon: CheckCircle2,
    };
  }
  if (status === "Pending") {
    return {
      pill: "bg-orange-500/10 text-orange-500",
      dot: "bg-orange-500",
      Icon: Clock,
    };
  }
  return {
    pill: "bg-red-500/10 text-red-500",
    dot: "bg-red-500",
    Icon: XCircle,
  };
}

export function ListsRow({ data }: { data: SuperadminDashboardData }) {
  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-11">
      {/* Recent Gyms (flex 4) */}
      <div className="flex h-[400px] flex-col rounded-2xl border border-[var(--border)]/60 bg-[var(--surface)] p-6 shadow-[0_4px_10px_rgba(0,0,0,0.05)] transition-transform duration-200 hover:scale-[1.02] xl:col-span-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[var(--foreground)]">
            Recent Gyms
          </h2>
          <Link
            href="/gyms"
            className="inline-flex items-center gap-1 text-xs font-bold text-[var(--foreground)] hover:underline"
          >
            <span>View All</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-4 flex-1 space-y-3 overflow-y-auto md:space-y-0 md:divide-y md:divide-[var(--border)]">
          {data.recentGyms.length === 0 ? (
            <p className="py-16 text-center text-sm text-[var(--muted)]">
              No recent gyms found.
            </p>
          ) : (
            data.recentGyms.map((gym, i) => {
              const href = gym.id ? `/gyms/${gym.id}` : "/gyms";
              return (
                <Link
                  key={`${gym.name}-${i}`}
                  href={href}
                  className="block transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.02]"
                >
                  {/* Mobile Card Layout */}
                  <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-4 md:hidden">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--foreground)]/10 text-[var(--foreground)]">
                        <User className="h-5 w-5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[15px] font-bold text-[var(--foreground)]">
                          {gym.name}
                        </p>
                        <p className="mt-0.5 text-xs text-[var(--muted)]">
                          {gym.date}
                        </p>
                      </div>
                      <MoreVertical className="h-5 w-5 shrink-0 text-[var(--muted)]" />
                    </div>
                    <div className="mt-4 flex items-center justify-between">
                      <span
                        className={`rounded-lg px-2.5 py-1.5 text-xs font-bold ${getPlanBadgeStyle(gym.plan)}`}
                      >
                        {gym.plan}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--foreground)]">
                        <span className="h-2 w-2 rounded-full bg-emerald-500" />
                        {gym.status}
                      </span>
                    </div>
                  </div>

                  {/* Desktop Row Layout */}
                  <div className="hidden items-center gap-3 py-3 text-xs md:flex">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--foreground)]/10 text-[var(--foreground)]">
                      <User className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-[4] truncate text-[13px] font-semibold text-[var(--foreground)]">
                      {gym.name}
                    </span>
                    <div className="flex-[3]">
                      <span
                        className={`inline-block rounded-md px-2 py-1 text-[11px] font-semibold ${getPlanBadgeStyle(gym.plan)}`}
                      >
                        {gym.plan}
                      </span>
                    </div>
                    <span className="inline-flex flex-[2] items-center gap-1.5 font-medium text-[var(--foreground)]">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      {gym.status}
                    </span>
                    <span className="flex-[3] truncate text-[var(--muted)]">
                      {gym.date}
                    </span>
                    <MoreVertical className="h-4 w-4 shrink-0 text-[var(--muted)]" />
                  </div>
                </Link>
              );
            })
          )}
        </div>
      </div>

      {/* Recent Invoices (flex 4) */}
      <div className="flex h-[400px] flex-col rounded-2xl border border-[var(--border)]/60 bg-[var(--surface)] p-6 shadow-[0_4px_10px_rgba(0,0,0,0.05)] transition-transform duration-200 hover:scale-[1.02] xl:col-span-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[var(--foreground)]">
            Recent Invoices
          </h2>
          <Link
            href="/finance?tab=1"
            className="inline-flex items-center gap-1 text-xs font-bold text-[var(--foreground)] hover:underline"
          >
            <span>View All</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-4 flex-1 space-y-3 overflow-y-auto md:space-y-0 md:divide-y md:divide-[var(--border)]">
          {data.recentInvoices.length === 0 ? (
            <p className="py-16 text-center text-sm text-[var(--muted)]">
              No recent invoices found.
            </p>
          ) : (
            data.recentInvoices.map((inv) => {
              const { pill, dot, Icon } = getInvoiceStatusStyle(inv.status);
              return (
                <Link
                  key={inv.id}
                  href="/finance?tab=1"
                  className="block transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.02]"
                >
                  {/* Mobile Card Layout */}
                  <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-4 md:hidden">
                    <div className="flex items-center justify-between">
                      <span className="text-[13px] text-[var(--muted)]">
                        {inv.id}
                      </span>
                      <span className="text-[15px] font-bold text-[var(--foreground)]">
                        ${inv.amount}
                      </span>
                    </div>
                    <p className="mt-2 truncate text-[15px] font-bold text-[var(--foreground)]">
                      {inv.gymName}
                    </p>
                    <div className="mt-3 flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--foreground)]">
                        <span className={`h-2 w-2 rounded-full ${dot}`} />
                        {inv.status}
                      </span>
                      <MoreVertical className="h-5 w-5 text-[var(--muted)]" />
                    </div>
                  </div>

                  {/* Desktop Row Layout */}
                  <div className="hidden items-center gap-3 py-3 text-[13px] md:flex">
                    <span className="flex-[3] truncate text-[var(--muted)]">
                      {inv.id}
                    </span>
                    <span className="flex-[3] truncate font-semibold text-[var(--foreground)]">
                      {inv.gymName}
                    </span>
                    <span className="flex-[2] font-semibold text-[var(--foreground)]">
                      ${inv.amount}
                    </span>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-[11px] font-bold ${pill}`}
                    >
                      <span>{inv.status}</span>
                      <Icon className="h-2.5 w-2.5" />
                    </span>
                  </div>
                </Link>
              );
            })
          )}
        </div>
      </div>

      {/* Activity Feed (flex 3) */}
      <div className="flex h-[400px] flex-col rounded-2xl border border-[var(--border)]/60 bg-[var(--surface)] p-6 shadow-[0_4px_10px_rgba(0,0,0,0.05)] transition-transform duration-200 hover:scale-[1.02] xl:col-span-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[var(--foreground)]">
            Activity Feed
          </h2>
          <Link
            href="/gyms"
            className="inline-flex items-center gap-1 text-xs font-bold text-[var(--foreground)] hover:underline"
          >
            <span>View All</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-6 flex-1 space-y-5 overflow-y-auto">
          {data.activities.length === 0 ? (
            <p className="py-16 text-center text-sm text-[var(--muted)]">
              No recent activity.
            </p>
          ) : (
            data.activities.map((act, idx) => {
              const href = act.gymId
                ? `/gyms/${act.gymId}`
                : act.type === "payment"
                  ? "/finance"
                  : "/gyms";
              const iconBg =
                act.type === "gym"
                  ? "bg-purple-500/10 text-purple-500"
                  : act.type === "payment"
                    ? "bg-emerald-500/10 text-emerald-500"
                    : "bg-blue-500/10 text-blue-500";
              const Icon =
                act.type === "gym"
                  ? UserPlus
                  : act.type === "payment"
                    ? Wallet
                    : Activity;

              return (
                <Link
                  key={`${act.title}-${idx}`}
                  href={href}
                  className="flex items-start gap-3 transition-opacity hover:opacity-80"
                >
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${iconBg}`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-bold text-[var(--foreground)]">
                      {act.title}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-[11px] text-[var(--muted)]">
                      {act.desc}
                    </p>
                  </div>
                  <span className="shrink-0 text-[11px] text-[var(--muted)]">
                    {act.time}
                  </span>
                </Link>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
