"use client";

import {
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  DollarSign,
  RefreshCw,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { SuperadminDashboardData } from "@/types/superadmin";

interface MetricCardItem {
  title: string;
  value: string;
  trend: string;
  positive: boolean;
  icon: LucideIcon;
  colorClass: string;
  bgClass: string;
}

function formatUsd(amount: number): string {
  return `$${Math.round(amount).toLocaleString("en-US")}`;
}

export function TopMetricsRow({ data }: { data: SuperadminDashboardData }) {
  const cards: MetricCardItem[] = [
    {
      title: "Total Gyms",
      value: data.totalGyms.toLocaleString("en-US"),
      trend: "this month",
      positive: true,
      icon: Building2,
      colorClass: "text-purple-600 dark:text-purple-400",
      bgClass: "bg-purple-500/10",
    },
    {
      title: "Active Gyms",
      value: data.activeGyms.toLocaleString("en-US"),
      trend: "this month",
      positive: true,
      icon: CheckCircle2,
      colorClass: "text-emerald-600 dark:text-emerald-400",
      bgClass: "bg-emerald-500/10",
    },
    {
      title: "Pending",
      value: data.gymStatus.pending.toLocaleString("en-US"),
      trend: "this month",
      positive: true,
      icon: Clock,
      colorClass: "text-orange-500",
      bgClass: "bg-orange-500/10",
    },
    {
      title: "App Users",
      value: data.totalUsers.toLocaleString("en-US"),
      trend: "this month",
      positive: true,
      icon: Users,
      colorClass: "text-blue-600 dark:text-blue-400",
      bgClass: "bg-blue-500/10",
    },
    {
      title: "MRR",
      value: formatUsd(data.mrr),
      trend: "vs last month",
      positive: true,
      icon: DollarSign,
      colorClass: "text-emerald-600 dark:text-emerald-400",
      bgClass: "bg-emerald-500/10",
    },
    {
      title: "Costs",
      value: formatUsd(data.costs),
      trend: "- 6.2% vs last month",
      positive: false,
      icon: Briefcase,
      colorClass: "text-red-500",
      bgClass: "bg-red-500/10",
    },
    {
      title: "Profit",
      value: formatUsd(data.profit),
      trend: "+ 22.3% vs last month",
      positive: true,
      icon: Wallet,
      colorClass: "text-fuchsia-500",
      bgClass: "bg-fuchsia-500/10",
    },
    {
      title: "Renewals",
      value: data.renewals.toLocaleString("en-US"),
      trend: "+ 18 this week",
      positive: true,
      icon: RefreshCw,
      colorClass: "text-amber-500",
      bgClass: "bg-amber-500/10",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-8">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.title}
            className="rounded-2xl border border-[var(--border)]/60 bg-[var(--surface)] p-3.5 shadow-[0_4px_10px_rgba(0,0,0,0.05)] transition-transform duration-200 hover:scale-[1.02]"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="truncate text-xs font-semibold text-[var(--muted)]">
                {card.title}
              </span>
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${card.bgClass}`}
              >
                <Icon className={`h-4 w-4 ${card.colorClass}`} />
              </span>
            </div>
            <p className="mt-3 text-xl font-bold tracking-tight text-[var(--foreground)]">
              {card.value}
            </p>
            <p
              className={`mt-2 truncate text-[10px] font-semibold ${
                card.positive ? "text-emerald-600 dark:text-emerald-400" : "text-red-500"
              }`}
            >
              {card.trend}
            </p>
          </div>
        );
      })}
    </div>
  );
}
