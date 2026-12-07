"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart2,
  BellRing,
  ChevronRight,
  Clock,
  Contact,
  CreditCard,
  Dumbbell,
  Headset,
  LayoutDashboard,
  Lock,
  Package,
  PieChart,
  Radio,
  Settings,
  ShieldCheck,
  User,
  UserCheck,
  Users,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { PlanStatus } from "@/lib/plan-status";

interface NavItem {
  title: string;
  route: string;
  icon: LucideIcon;
  badgeCount?: number;
}

interface NavSection {
  label: string;
  items: NavItem[];
}

interface SidebarProps {
  appName?: string;
  unreadNotifications: number;
  planStatus: PlanStatus;
  onUpgradeClick: () => void;
  onNavigate?: () => void;
}

export function Sidebar({
  appName = "FitZone",
  unreadNotifications,
  planStatus,
  onUpgradeClick,
  onNavigate,
}: SidebarProps) {
  const pathname = usePathname();
  const isDashboardActive = pathname === "/dashboard" || pathname === "/";

  const sections: NavSection[] = [
    {
      label: "PEOPLE",
      items: [
        { title: "Members", route: "/members", icon: Users },
        { title: "Trainers", route: "/trainers", icon: Contact },
        { title: "Staff", route: "/staff", icon: UserCheck },
      ],
    },
    {
      label: "MEMBERSHIP",
      items: [
        { title: "Membership Plans", route: "/plans", icon: CreditCard },
        { title: "Attendance", route: "/attendance", icon: Clock },
      ],
    },
    {
      label: "FINANCE",
      items: [
        { title: "Payments", route: "/payments", icon: CreditCard },
        { title: "Expenses", route: "/expenses", icon: PieChart },
      ],
    },
    {
      label: "OPERATIONS",
      items: [
        { title: "Inventory", route: "/inventory", icon: Package },
        { title: "Equipment", route: "/equipment", icon: Dumbbell },
      ],
    },
    {
      label: "REPORTS",
      items: [{ title: "Reports & Analytics", route: "/reports", icon: BarChart2 }],
    },
    {
      label: "COMMUNICATION",
      items: [
        {
          title: "Notifications",
          route: "/notifications",
          icon: BellRing,
          badgeCount: unreadNotifications,
        },
        { title: "Support", route: "/support", icon: Headset },
        { title: "Broadcasts", route: "/broadcasts", icon: Radio },
      ],
    },
    {
      label: "SYSTEM",
      items: [
        { title: "Settings", route: "/settings", icon: Settings },
        { title: "Profile", route: "/profile", icon: User },
      ],
    },
  ];

  const { hasPlan, currentPlan, planDaysRemaining, trialDaysRemaining, requiresUpgrade } =
    planStatus;

  const planHeading =
    hasPlan && planDaysRemaining > 0 && currentPlan
      ? `${currentPlan[0].toUpperCase()}${currentPlan.slice(1)} Active`
      : hasPlan && planDaysRemaining <= 0
        ? "Plan Expired"
        : trialDaysRemaining > 0
          ? `${trialDaysRemaining} Days Trial Left`
          : "Trial Expired";

  const planSubtext =
    hasPlan && planDaysRemaining > 0
      ? `${planDaysRemaining} days remaining on your plan.`
      : "Upgrade to Pro for more features.";

  return (
    <aside className="flex h-full w-[260px] shrink-0 flex-col bg-[#161616] text-white">
      {/* Brand Logo */}
      <div className="flex items-center gap-3 px-6 pt-8 pb-6">
        <div className="rounded-lg bg-[#CFFF50]/10 p-1.5">
          <Dumbbell className="h-6 w-6 text-[#CFFF50]" />
        </div>
        <div>
          <div className="text-[20px] leading-tight font-bold text-white">{appName}</div>
          <div className="text-[10px] tracking-[1.2px] text-white/55 uppercase">
            GYM MANAGEMENT
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-4 pb-4">
        <Link
          href="/dashboard"
          onClick={onNavigate}
          className={`mb-2 flex items-center rounded-xl px-4 py-3 transition-transform duration-150 hover:scale-[1.02] ${
            isDashboardActive
              ? "bg-[#FDEBCA] font-semibold text-black"
              : "font-medium text-white/70 hover:bg-white/5"
          }`}
        >
          <LayoutDashboard
            className={`mr-4 h-5 w-5 ${isDashboardActive ? "text-black" : "text-white/55"}`}
          />
          <span className="text-[14px]">Dashboard</span>
          {isDashboardActive && <ChevronRight className="ml-auto h-4 w-4 text-black" />}
        </Link>

        {sections.map((section) => (
          <div key={section.label}>
            <div className="pt-6 pb-2 pl-3 text-[11px] font-bold tracking-[1.2px] text-white/38">
              {section.label}
            </div>
            <div className="space-y-1">
              {section.items.map((item) => {
                const isActive = pathname === item.route;
                const Icon = requiresUpgrade ? Lock : item.icon;
                const iconColor = requiresUpgrade
                  ? "text-red-400"
                  : isActive
                    ? "text-white"
                    : "text-white/55";

                if (requiresUpgrade) {
                  return (
                    <button
                      key={item.route}
                      type="button"
                      onClick={() => {
                        onNavigate?.();
                        onUpgradeClick();
                      }}
                      className="flex w-full items-center rounded-xl px-3 py-2.5 text-left text-[14px] text-white/70 transition-transform duration-150 hover:scale-[1.02] hover:bg-white/5"
                    >
                      <Icon className={`mr-4 h-5 w-5 ${iconColor}`} />
                      <span>{item.title}</span>
                    </button>
                  );
                }

                return (
                  <Link
                    key={item.route}
                    href={item.route}
                    onClick={onNavigate}
                    className={`flex items-center rounded-xl px-3 py-2.5 text-[14px] transition-transform duration-150 hover:scale-[1.02] ${
                      isActive
                        ? "bg-white/10 font-semibold text-white"
                        : "font-normal text-white/70 hover:bg-white/5"
                    }`}
                  >
                    <Icon className={`mr-4 h-5 w-5 ${iconColor}`} />
                    <span>{item.title}</span>
                    {(item.badgeCount ?? 0) > 0 && (
                      <span className="ml-auto rounded-[10px] bg-red-500 px-2 py-0.5 text-[12px] font-bold text-white">
                        {item.badgeCount}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}

        {/* Plan / Upgrade Card */}
        <div className="mt-8 pb-4">
          <div className="rounded-2xl bg-gradient-to-br from-[#CFFF50] to-[#A1D010] p-4 text-black">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-black/10 p-2">
                {hasPlan ? (
                  <ShieldCheck className="h-[18px] w-[18px] text-black" />
                ) : (
                  <Zap className="h-[18px] w-[18px] text-black" />
                )}
              </div>
              <div className="truncate text-[14px] font-bold">{planHeading}</div>
            </div>
            <p className="mt-2 text-[12px] text-black/85">{planSubtext}</p>
            <Link
              href="/choose-plan"
              onClick={onNavigate}
              className="mt-3 block w-full rounded-[10px] bg-black py-2.5 text-center text-[13px] font-semibold text-white transition-opacity hover:opacity-90"
            >
              {hasPlan ? "Manage Plan" : "Upgrade Plan"}
            </Link>
          </div>
        </div>
      </nav>
    </aside>
  );
}
