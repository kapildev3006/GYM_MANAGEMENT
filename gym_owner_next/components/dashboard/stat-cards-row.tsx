"use client";

import { DollarSign, Dumbbell, UserPlus, Users, type LucideIcon } from "lucide-react";
import type { DashboardData } from "@/types/dashboard";

interface StatCardItem {
  title: string;
  value: string;
  subtitle: string;
  icon: LucideIcon;
  iconColorClass: string;
  iconBgClass: string;
}

export function StatCardsRow({ data }: { data: DashboardData }) {
  const cards: StatCardItem[] = [
    {
      title: "Total Members",
      value: String(data.totalMembers),
      subtitle: "Current total",
      icon: Users,
      iconColorClass: "text-purple-600 dark:text-purple-400",
      iconBgClass: "bg-purple-50 dark:bg-purple-950/50",
    },
    {
      title: "Active Members",
      value: String(data.activeMembers),
      subtitle: "Currently active",
      icon: Dumbbell,
      iconColorClass: "text-green-600 dark:text-green-400",
      iconBgClass: "bg-green-50 dark:bg-green-950/50",
    },
    {
      title: "Trainers",
      value: String(data.totalTrainers),
      subtitle: "Total staff",
      icon: UserPlus,
      iconColorClass: "text-orange-500 dark:text-orange-400",
      iconBgClass: "bg-orange-50 dark:bg-orange-950/50",
    },
    {
      title: "Monthly Revenue",
      value: `₹${Math.round(data.monthlyRevenue)}`,
      subtitle: "This month",
      icon: DollarSign,
      iconColorClass: "text-green-700 dark:text-green-400",
      iconBgClass: "bg-green-50 dark:bg-green-950/50",
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 min-[320px]:grid-cols-2 md:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.title}
            className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-3 py-4 transition-transform duration-150 hover:scale-[1.02]"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="line-clamp-2 text-[12px] font-semibold text-[var(--muted)]">
                {card.title}
              </span>
              <div className={`shrink-0 rounded-lg p-1.5 ${card.iconBgClass}`}>
                <Icon className={`h-4 w-4 ${card.iconColorClass}`} />
              </div>
            </div>
            <div className="mt-3 text-[20px] font-bold text-[var(--foreground)]">
              {card.value}
            </div>
            <div className="mt-3 text-[10px] font-semibold text-gray-500 dark:text-gray-400">
              {card.subtitle}
            </div>
          </div>
        );
      })}
    </div>
  );
}
