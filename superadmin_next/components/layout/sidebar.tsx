"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart2,
  Clock,
  FileOutput,
  LayoutDashboard,
  LifeBuoy,
  List,
  Radio,
  Settings,
  User,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";

interface NavItem {
  title: string;
  route: string;
  icon: LucideIcon;
  matchPrefixes?: string[];
}

interface NavSection {
  label: string;
  items: NavItem[];
}

interface SidebarProps {
  compact?: boolean;
  onNavigate?: () => void;
}

const SECTIONS: NavSection[] = [
  {
    label: "MANAGEMENT",
    items: [
      { title: "Gym Owners", route: "/gyms", icon: Users, matchPrefixes: ["/gyms"] },
      { title: "Subscription Plans", route: "/plans", icon: List },
      {
        title: "Active Subscriptions",
        route: "/subscriptions",
        icon: Clock,
        matchPrefixes: ["/subscriptions"],
      },
    ],
  },
  {
    label: "FINANCE",
    items: [{ title: "Finance", route: "/finance", icon: Wallet }],
  },
  {
    label: "ANALYTICS",
    items: [
      { title: "Analytics", route: "/analytics", icon: BarChart2 },
      { title: "Reports", route: "/reports", icon: FileOutput },
    ],
  },
  {
    label: "SUPPORT",
    items: [
      { title: "Support", route: "/support", icon: LifeBuoy },
      { title: "Broadcast", route: "/broadcast", icon: Radio },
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

export function Sidebar({ compact = false, onNavigate }: SidebarProps) {
  const pathname = usePathname();
  const isDashboardActive = pathname === "/dashboard" || pathname === "/";

  const isItemActive = (item: NavItem) => {
    if (pathname === item.route) return true;
    return (
      item.matchPrefixes?.some((prefix) => pathname.startsWith(prefix)) ?? false
    );
  };

  return (
    <aside
      className={`flex h-full shrink-0 flex-col bg-[#161616] text-white select-none ${
        compact ? "w-20 lg:w-[260px]" : "w-[280px] lg:w-[260px]"
      }`}
    >
      {/* Brand Header */}
      <div className={compact ? "px-3 pt-8 pb-6 lg:px-6" : "px-6 pt-8 pb-6"}>
        <Link
          href="/dashboard"
          onClick={onNavigate}
          className={`flex flex-col ${compact ? "items-center lg:items-start" : ""}`}
        >
          {compact ? (
            <>
              <span className="text-[28px] font-bold text-[#F59E0B] lg:hidden">
                X
              </span>
              <span className="hidden text-2xl font-bold tracking-tight lg:inline">
                <span className="text-white">GYM </span>
                <span className="text-[#F59E0B]">X</span>
              </span>
            </>
          ) : (
            <span className="text-2xl font-bold tracking-tight">
              <span className="text-white">GYM </span>
              <span className="text-[#F59E0B]">X</span>
            </span>
          )}
          <span
            className={`mt-1 text-[10px] font-semibold tracking-[1.2px] text-white/70 ${
              compact ? "hidden lg:block" : ""
            }`}
          >
            SUPER ADMIN
          </span>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto pb-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <Link
          href="/dashboard"
          onClick={onNavigate}
          title="Dashboard"
          className={`mx-3 my-0.5 flex items-center gap-3 rounded-lg border-l-[3px] py-2.5 text-[13px] transition-all duration-150 lg:mx-4 lg:px-4 ${
            compact ? "justify-center px-0 lg:justify-start" : "px-4"
          } ${
            isDashboardActive
              ? "border-[#F59E0B] bg-[#2A2A2A] font-semibold text-white"
              : "border-transparent text-white/70 hover:bg-white/10 hover:text-white"
          }`}
        >
          <LayoutDashboard
            className={`h-[18px] w-[18px] ${
              isDashboardActive ? "text-[#F59E0B]" : "text-white/70"
            }`}
          />
          <span className={compact ? "hidden lg:inline" : ""}>Dashboard</span>
        </Link>

        {SECTIONS.map((section) => (
          <div key={section.label} className="mt-6">
            <p
              className={`px-6 pb-2 text-[10px] font-semibold tracking-wider text-white/55 ${
                compact ? "hidden lg:block" : ""
              }`}
            >
              {section.label}
            </p>
            <div className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = item.icon;
                const active = isItemActive(item);
                return (
                  <Link
                    key={item.route}
                    href={item.route}
                    onClick={onNavigate}
                    title={item.title}
                    className={`mx-3 flex items-center gap-3 rounded-lg border-l-[3px] py-2.5 text-[13px] transition-all duration-150 lg:mx-4 lg:px-4 ${
                      compact ? "justify-center px-0 lg:justify-start" : "px-4"
                    } ${
                      active
                        ? "border-[#F59E0B] bg-[#2A2A2A] font-semibold text-white"
                        : "border-transparent text-white/70 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <Icon
                      className={`h-[18px] w-[18px] shrink-0 ${
                        active ? "text-[#F59E0B]" : "text-white/70"
                      }`}
                    />
                    <span
                      className={`truncate ${compact ? "hidden lg:inline" : ""}`}
                    >
                      {item.title}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
    </aside>
  );
}
