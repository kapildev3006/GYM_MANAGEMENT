"use client";

import Link from "next/link";
import {
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  Clock,
  MoreVertical,
  User,
  XCircle,
} from "lucide-react";
import type {
  DashboardData,
  RecentMember,
  RecentTransaction,
  UpcomingRenewal,
} from "@/types/dashboard";

function formatDate(value: string | undefined, includeYear = true): string {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    ...(includeYear ? { year: "numeric" } : {}),
  });
}

function formatShortDate(value: string | undefined): string {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "2-digit",
  });
}

export function ListsRow({ data }: { data: DashboardData }) {
  return (
    <div className="flex gap-4 overflow-x-auto pb-1 lg:grid lg:grid-cols-11 lg:overflow-visible lg:pb-0">
      <div className="w-[320px] shrink-0 lg:col-span-4 lg:w-auto">
        <ListCard title="Recent Members" route="/members">
          <RecentMembersList members={data.recentMembers} />
        </ListCard>
      </div>
      <div className="w-[320px] shrink-0 lg:col-span-4 lg:w-auto">
        <ListCard title="Recent Payments" route="/payments">
          <RecentPaymentsList payments={data.recentTransactions} />
        </ListCard>
      </div>
      <div className="w-[320px] shrink-0 lg:col-span-3 lg:w-auto">
        <ListCard title="Upcoming Renewals" route="/members">
          <UpcomingRenewalsList renewals={data.upcomingRenewals} />
        </ListCard>
      </div>
    </div>
  );
}

function ListCard({
  title,
  route,
  children,
}: {
  title: string;
  route: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-[400px] flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 transition-transform duration-150 hover:scale-[1.02]">
      <div className="flex items-center justify-between">
        <h2 className="text-[16px] font-bold text-[var(--foreground)]">{title}</h2>
        <Link
          href={route}
          className="flex items-center gap-1 text-[12px] font-medium text-slate-800 hover:underline dark:text-[#CFFF50]"
        >
          <span>View All</span>
          <ChevronRight className="h-4 w-4" />
        </Link>
      </div>
      <div className="mt-4 min-h-0 flex-1 overflow-y-auto">{children}</div>
    </div>
  );
}

function getPlanBadgeClasses(planName: string): string {
  if (planName.includes("Gold")) {
    return "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400";
  }
  if (planName.includes("Pro")) {
    return "border-purple-500/30 bg-purple-500/10 text-purple-600 dark:text-purple-400";
  }
  if (planName.includes("Silver")) {
    return "border-slate-500/30 bg-slate-500/10 text-slate-600 dark:text-slate-300";
  }
  return "border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400";
}

function RecentMembersList({ members }: { members: RecentMember[] }) {
  if (members.length === 0) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-[var(--muted)]">
        No recent members.
      </div>
    );
  }

  return (
    <div className="divide-y divide-[var(--border)]">
      {members.map((m, idx) => {
        const planName = m.membershipPlan || "Plan";
        const status = m.status || "Active";
        return (
          <div key={m._id || idx} className="flex items-center gap-3 py-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--border)]">
              {m.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={m.imageUrl}
                  alt={m.name || "Member"}
                  className="h-full w-full object-cover"
                />
              ) : (
                <User className="h-4 w-4 text-[var(--muted)]" />
              )}
            </div>
            <div className="min-w-0 flex-1 truncate text-[13px] font-semibold">
              {m.name || "Unknown"}
            </div>
            <div className="flex-1">
              <span
                className={`inline-block rounded-md border px-2 py-1 text-[11px] font-bold ${getPlanBadgeClasses(
                  planName,
                )}`}
              >
                {planName}
              </span>
            </div>
            <div
              className={`flex-1 text-[12px] font-medium ${
                status === "Active" ? "text-green-600 dark:text-green-400" : "text-red-500"
              }`}
            >
              {status}
            </div>
            <div className="hidden flex-1 text-[12px] text-[var(--muted)] sm:block">
              {formatDate(m.joinDate, true)}
            </div>
            <MoreVertical className="h-4 w-4 shrink-0 text-[var(--muted)]" />
          </div>
        );
      })}
    </div>
  );
}

function RecentPaymentsList({ payments }: { payments: RecentTransaction[] }) {
  if (payments.length === 0) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-[var(--muted)]">
        No recent payments.
      </div>
    );
  }

  return (
    <div className="divide-y divide-[var(--border)]">
      {payments.map((p, idx) => {
        const status = p.status || "Completed";
        const isPaid = status === "Completed";
        const isPending = status === "Pending";

        const badgeClass = isPaid
          ? "bg-green-500/10 text-green-600 dark:text-green-400"
          : isPending
            ? "bg-orange-500/10 text-orange-500"
            : "bg-red-500/10 text-red-500";

        let memberName = "Unknown Member";
        if (p.memberId === null) {
          memberName = "Deleted Member";
        } else if (typeof p.memberId === "object" && p.memberId?.name) {
          memberName = p.memberId.name;
        }

        return (
          <div key={p._id || idx} className="flex items-center gap-2 py-3">
            <div className="w-16 shrink-0 text-[12px] text-[var(--muted)]">
              {formatShortDate(p.date)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[13px] font-medium">{memberName}</div>
              {p.description && (
                <div className="truncate text-[10px] text-[var(--muted)]">{p.description}</div>
              )}
            </div>
            <div className="w-16 shrink-0 text-[13px] font-bold">₹{p.amount ?? 0}</div>
            <span
              className={`inline-flex shrink-0 items-center gap-1 rounded-xl px-2 py-1 text-[10px] font-bold ${badgeClass}`}
            >
              <span>{status}</span>
              {isPaid ? (
                <CheckCircle2 className="h-2.5 w-2.5" />
              ) : isPending ? (
                <Clock className="h-2.5 w-2.5" />
              ) : (
                <XCircle className="h-2.5 w-2.5" />
              )}
            </span>
            <MoreVertical className="ml-2 h-4 w-4 shrink-0 text-[var(--muted)]" />
          </div>
        );
      })}
    </div>
  );
}

function UpcomingRenewalsList({ renewals }: { renewals: UpcomingRenewal[] }) {
  if (renewals.length === 0) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-[var(--muted)]">
        No upcoming renewals.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {renewals.map((r, idx) => (
        <div key={r._id || idx} className="flex items-start gap-3">
          <div className="rounded-full bg-orange-500/10 p-2 text-orange-500">
            <CalendarClock className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[13px] font-semibold">{r.name || "Unknown"}</div>
            <div className="mt-0.5 truncate text-[12px] text-[var(--muted)]">
              {r.membershipPlan || "Plan"}
            </div>
          </div>
          <div className="shrink-0 text-[11px] text-[var(--muted)]">
            {formatDate(r.expiryDate, false)}
          </div>
        </div>
      ))}
    </div>
  );
}
