"use client";

import Link from "next/link";
import {
  Banknote,
  BellRing,
  CalendarPlus,
  CheckSquare,
  UserPlus,
  type LucideIcon,
} from "lucide-react";

interface QuickAction {
  label: string;
  route: string;
  icon: LucideIcon;
  colorClass: string;
}

const ACTIONS: QuickAction[] = [
  {
    label: "Add Member",
    route: "/members?action=add",
    icon: UserPlus,
    colorClass: "text-purple-600 dark:text-purple-400",
  },
  {
    label: "Mark Attendance",
    route: "/attendance",
    icon: CheckSquare,
    colorClass: "text-green-600 dark:text-green-400",
  },
  {
    label: "Collect Payment",
    route: "/payments",
    icon: Banknote,
    colorClass: "text-orange-500 dark:text-orange-400",
  },
  {
    label: "Add Trainer",
    route: "/trainers?action=add",
    icon: UserPlus,
    colorClass: "text-blue-600 dark:text-blue-400",
  },
  {
    label: "Create Plan",
    route: "/plans?action=add",
    icon: CalendarPlus,
    colorClass: "text-purple-600 dark:text-purple-400",
  },
  {
    label: "Send Notification",
    route: "/notifications",
    icon: BellRing,
    colorClass: "text-orange-500 dark:text-orange-400",
  },
];

export function BottomActionsRow() {
  return (
    <div className="flex gap-4 overflow-x-auto py-1">
      {ACTIONS.map((action) => {
        const Icon = action.icon;
        return (
          <Link
            key={action.label}
            href={action.route}
            className="flex shrink-0 items-center gap-2 rounded-[30px] border border-[var(--border)] bg-[var(--surface)] px-5 py-3 shadow-xs transition-transform duration-150 hover:scale-105"
          >
            <Icon className={`h-4 w-4 ${action.colorClass}`} />
            <span className="text-[13px] font-bold text-[var(--foreground)]">
              {action.label}
            </span>
          </Link>
        );
      })}
    </div>
  );
}
