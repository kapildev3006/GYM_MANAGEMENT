"use client";

import { env } from "@/lib/env";

export interface SpecializationStyle {
  badgeClasses: string;
  gradientClasses: string;
  ringClasses: string;
  avatarBgClasses: string;
  avatarTextClasses: string;
  shadowStyle: string;
}

export function getSpecializationStyle(specialization: string): SpecializationStyle {
  const lower = specialization.toLowerCase();
  if (lower.includes("yoga") || lower.includes("pilates") || lower.includes("flexibility")) {
    return {
      badgeClasses: "border-purple-500/20 bg-purple-500/10 text-purple-600 dark:text-purple-400",
      gradientClasses: "from-purple-500/15 to-transparent",
      ringClasses: "border-purple-500/30",
      avatarBgClasses: "bg-purple-500/10",
      avatarTextClasses: "text-purple-600 dark:text-purple-400",
      shadowStyle: "0 10px 24px rgba(168, 85, 247, 0.08)",
    };
  }
  if (lower.includes("cardio") || lower.includes("endurance") || lower.includes("hiit")) {
    return {
      badgeClasses: "border-orange-500/20 bg-orange-500/10 text-orange-600 dark:text-orange-400",
      gradientClasses: "from-orange-500/15 to-transparent",
      ringClasses: "border-orange-500/30",
      avatarBgClasses: "bg-orange-500/10",
      avatarTextClasses: "text-orange-600 dark:text-orange-400",
      shadowStyle: "0 10px 24px rgba(249, 115, 22, 0.08)",
    };
  }
  if (lower.includes("strength") || lower.includes("bodybuilding") || lower.includes("weights")) {
    return {
      badgeClasses: "border-red-500/20 bg-red-500/10 text-red-600 dark:text-red-400",
      gradientClasses: "from-red-500/15 to-transparent",
      ringClasses: "border-red-500/30",
      avatarBgClasses: "bg-red-500/10",
      avatarTextClasses: "text-red-600 dark:text-red-400",
      shadowStyle: "0 10px 24px rgba(239, 68, 68, 0.08)",
    };
  }
  if (lower.includes("crossfit") || lower.includes("functional")) {
    return {
      badgeClasses: "border-blue-500/20 bg-blue-500/10 text-blue-600 dark:text-blue-400",
      gradientClasses: "from-blue-500/15 to-transparent",
      ringClasses: "border-blue-500/30",
      avatarBgClasses: "bg-blue-500/10",
      avatarTextClasses: "text-blue-600 dark:text-blue-400",
      shadowStyle: "0 10px 24px rgba(59, 130, 246, 0.08)",
    };
  }
  if (lower.includes("nutrition") || lower.includes("diet")) {
    return {
      badgeClasses: "border-green-500/20 bg-green-500/10 text-green-600 dark:text-green-400",
      gradientClasses: "from-green-500/15 to-transparent",
      ringClasses: "border-green-500/30",
      avatarBgClasses: "bg-green-500/10",
      avatarTextClasses: "text-green-600 dark:text-green-400",
      shadowStyle: "0 10px 24px rgba(34, 197, 94, 0.08)",
    };
  }
  return {
    badgeClasses: "border-teal-500/20 bg-teal-500/10 text-teal-600 dark:text-teal-400",
    gradientClasses: "from-teal-500/15 to-transparent",
    ringClasses: "border-teal-500/30",
    avatarBgClasses: "bg-teal-500/10",
    avatarTextClasses: "text-teal-600 dark:text-teal-400",
    shadowStyle: "0 10px 24px rgba(20, 184, 166, 0.08)",
  };
}

export function SpecializationBadge({ specialization }: { specialization: string }) {
  const style = getSpecializationStyle(specialization);
  return (
    <span
      className={`inline-block max-w-full truncate rounded-full border px-3 py-1 text-[12px] font-bold ${style.badgeClasses}`}
    >
      {specialization}
    </span>
  );
}

export function resolveMediaUrl(url?: string | null): string | null {
  if (!url) return null;
  const cleaned = url.replace(/\\/g, "/");
  if (cleaned.startsWith("http") || cleaned.startsWith("blob:") || cleaned.startsWith("data:")) {
    return cleaned;
  }
  return `${env.socketUrl}/${cleaned.replace(/^\/+/, "")}`;
}
