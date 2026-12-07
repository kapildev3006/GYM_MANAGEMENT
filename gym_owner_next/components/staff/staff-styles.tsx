"use client";

export interface RoleStyle {
  badgeClasses: string;
  gradientClasses: string;
  ringClasses: string;
  avatarBgClasses: string;
  avatarTextClasses: string;
  shadowStyle: string;
}

export function getRoleStyle(role: string): RoleStyle {
  const lower = role.toLowerCase();
  if (lower.includes("manager")) {
    return {
      badgeClasses: "border-purple-500/20 bg-purple-500/10 text-purple-600 dark:text-purple-400",
      gradientClasses: "from-purple-500/15 to-transparent",
      ringClasses: "border-purple-500/30",
      avatarBgClasses: "bg-purple-500/10",
      avatarTextClasses: "text-purple-600 dark:text-purple-400",
      shadowStyle: "0 10px 24px rgba(168, 85, 247, 0.08)",
    };
  }
  if (lower.includes("front desk") || lower.includes("reception")) {
    return {
      badgeClasses: "border-blue-500/20 bg-blue-500/10 text-blue-600 dark:text-blue-400",
      gradientClasses: "from-blue-500/15 to-transparent",
      ringClasses: "border-blue-500/30",
      avatarBgClasses: "bg-blue-500/10",
      avatarTextClasses: "text-blue-600 dark:text-blue-400",
      shadowStyle: "0 10px 24px rgba(59, 130, 246, 0.08)",
    };
  }
  if (lower.includes("clean") || lower.includes("maintenance")) {
    return {
      badgeClasses: "border-orange-500/20 bg-orange-500/10 text-orange-600 dark:text-orange-400",
      gradientClasses: "from-orange-500/15 to-transparent",
      ringClasses: "border-orange-500/30",
      avatarBgClasses: "bg-orange-500/10",
      avatarTextClasses: "text-orange-600 dark:text-orange-400",
      shadowStyle: "0 10px 24px rgba(249, 115, 22, 0.08)",
    };
  }
  return {
    badgeClasses: "border-green-500/20 bg-green-500/10 text-green-600 dark:text-green-400",
    gradientClasses: "from-green-500/15 to-transparent",
    ringClasses: "border-green-500/30",
    avatarBgClasses: "bg-green-500/10",
    avatarTextClasses: "text-green-600 dark:text-green-400",
    shadowStyle: "0 10px 24px rgba(34, 197, 94, 0.08)",
  };
}

export function RoleBadge({ role }: { role: string }) {
  const style = getRoleStyle(role);
  return (
    <span
      className={`inline-block max-w-full truncate rounded-full border px-3 py-1 text-[12px] font-bold ${style.badgeClasses}`}
    >
      {role}
    </span>
  );
}
