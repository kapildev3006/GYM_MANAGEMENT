"use client";

import Link from "next/link";
import {
  BellRing,
  CheckSquare,
  LayoutGrid,
  UserPlus,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";

interface QuickAction {
  title: string;
  href: string;
  icon: LucideIcon;
  colorClass: string;
  bgClass: string;
}

const ACTIONS: QuickAction[] = [
  {
    title: "Add Gym",
    href: "/gyms",
    icon: UserPlus,
    colorClass: "text-purple-500",
    bgClass: "bg-purple-500/10",
  },
  {
    title: "Approvals",
    href: "/gyms?status=Pending",
    icon: CheckSquare,
    colorClass: "text-emerald-500",
    bgClass: "bg-emerald-500/10",
  },
  {
    title: "Invoices",
    href: "/finance?tab=1",
    icon: Wallet,
    colorClass: "text-orange-500",
    bgClass: "bg-orange-500/10",
  },
  {
    title: "Admins",
    href: "/admins",
    icon: Users,
    colorClass: "text-blue-500",
    bgClass: "bg-blue-500/10",
  },
  {
    title: "Plans",
    href: "/plans?add=1",
    icon: LayoutGrid,
    colorClass: "text-pink-500",
    bgClass: "bg-pink-500/10",
  },
  {
    title: "Broadcast",
    href: "/broadcast",
    icon: BellRing,
    colorClass: "text-amber-500",
    bgClass: "bg-amber-500/10",
  },
];

export function BottomActionsRow() {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
      {ACTIONS.map((action) => {
        const Icon = action.icon;
        return (
          <Link
            key={action.title}
            href={action.href}
            className="flex flex-col items-center justify-center rounded-xl border border-[var(--border)]/60 bg-[var(--surface)] px-2 py-5 shadow-[0_4px_10px_rgba(0,0,0,0.05)] transition-transform duration-200 hover:scale-[1.02]"
          >
            <span
              className={`flex h-12 w-12 items-center justify-center rounded-full ${action.bgClass}`}
            >
              <Icon className={`h-6 w-6 ${action.colorClass}`} />
            </span>
            <span className="mt-3 truncate text-[13px] font-bold text-[var(--foreground)]">
              {action.title}
            </span>
          </Link>
        );
      })}
    </div>
  );
}
